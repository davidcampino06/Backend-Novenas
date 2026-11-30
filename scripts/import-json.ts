/**
 * Importa los datos del borrador anterior (carpeta data/ con archivos JSON) a PostgreSQL.
 * Uso: npm run db:import-json -- "C:\ruta\a\proyecto personal\data"
 * Es seguro ejecutarlo varias veces: no duplica registros.
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import { db, pool } from '../src/db/index.js'
import { attendances, bingos, feePayments, feeSettings, meetings, users } from '../src/db/schema.js'
import { ensureMeetings } from '../src/modules/meetings/meetings.service.js'
import { and, eq } from 'drizzle-orm'

type JsonUser = { id: string; name: string; phone: string; passwordHash: string; role: 'admin' | 'participant'; active: boolean; createdAt: string }
type JsonMeeting = { day: number; date: string; time: string; place: string; host: string; notes: string }
type JsonAttendance = { day: number; userId: string; status: 'attending' | 'not_attending' | 'pending' }
type JsonFees = { amount: number; paidUserIds: string[] }
type JsonBingo = { number: string; date: string; amount: number; notes: string; createdBy?: string }

const dataDir = process.argv[2]
if (!dataDir) {
  console.error('Indica la carpeta de datos. Ejemplo: npm run db:import-json -- "../proyecto personal/data"')
  process.exit(1)
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await fs.readFile(path.join(dataDir!, file), 'utf8')) as T
  } catch {
    return fallback
  }
}

const jsonUsers = await readJson<JsonUser[]>('users.json', [])
const jsonMeetings = await readJson<JsonMeeting[]>('meetings.json', [])
const jsonAttendance = await readJson<JsonAttendance[]>('attendance.json', [])
const jsonFees = await readJson<JsonFees | null>('fees.json', null)
const jsonBingos = await readJson<JsonBingo[]>('bingos.json', [])

const year = Number(jsonMeetings[0]?.date?.slice(0, 4)) || new Date().getFullYear()

try {
  for (const user of jsonUsers) {
    await db
      .insert(users)
      .values({ id: user.id, name: user.name, phone: user.phone.replace(/\D/g, ''), passwordHash: user.passwordHash, role: user.role, active: user.active, createdAt: new Date(user.createdAt) })
      .onConflictDoNothing()
  }
  console.log(`Integrantes: ${jsonUsers.length}`)

  await ensureMeetings(year)
  for (const meeting of jsonMeetings) {
    await db
      .update(meetings)
      .set({ time: meeting.time, place: meeting.place, host: meeting.host, notes: meeting.notes })
      .where(and(eq(meetings.year, year), eq(meetings.day, meeting.day)))
  }
  console.log(`Encuentros ${year}: ${jsonMeetings.length}`)

  const savedMeetings = await db.select().from(meetings).where(eq(meetings.year, year))
  for (const record of jsonAttendance) {
    const meeting = savedMeetings.find((item) => item.day === record.day)
    if (!meeting) continue
    await db.insert(attendances).values({ meetingId: meeting.id, userId: record.userId, status: record.status }).onConflictDoNothing()
  }
  console.log(`Asistencias: ${jsonAttendance.length}`)

  if (jsonFees) {
    await db.insert(feeSettings).values({ year, amount: jsonFees.amount }).onConflictDoNothing()
    for (const userId of jsonFees.paidUserIds) await db.insert(feePayments).values({ year, userId }).onConflictDoNothing()
    console.log(`Cuota: $${jsonFees.amount} · pagos: ${jsonFees.paidUserIds.length}`)
  }

  for (const bingo of jsonBingos) {
    await db.insert(bingos).values({ year, number: bingo.number, date: bingo.date, amount: bingo.amount, notes: bingo.notes ?? '', createdById: bingo.createdBy ?? null })
  }
  console.log(`Bingos: ${jsonBingos.length}`)
  console.log('Importación terminada.')
} finally {
  await pool.end()
}
