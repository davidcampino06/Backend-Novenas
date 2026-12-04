/**
 * Restaura un respaldo descargado desde la app (Familia → Descargar respaldo).
 * Uso: npm run db:restore -- "C:\ruta\novena-respaldo-2026-12-10.json"
 * No borra ni sobrescribe nada: solo agrega lo que falte, así que se puede ejecutar varias veces.
 */
import fs from 'node:fs/promises'
import { and, eq } from 'drizzle-orm'
import { db, pool } from '../src/db/index.js'
import { attendances, bingoSettings, bingos, feePayments, feeSettings, meetings, users } from '../src/db/schema.js'

const file = process.argv[2]
if (!file) {
  console.error('Indica el archivo de respaldo. Ejemplo: npm run db:restore -- "novena-respaldo.json"')
  process.exit(1)
}

type Row = Record<string, unknown>
const backup = JSON.parse(await fs.readFile(file, 'utf8')) as { app?: string; tables?: Record<string, Row[]> }
if (backup.app !== 'novena-familiar' || !backup.tables) {
  console.error('Ese archivo no parece un respaldo de Novena Familiar.')
  process.exit(1)
}

/** Las fechas llegan como texto en el JSON; las columnas timestamp necesitan Date. */
const DATE_KEYS = ['createdAt', 'updatedAt', 'paidAt']
const revive = <T extends Row>(row: T): T => {
  const copy: Row = { ...row }
  for (const key of DATE_KEYS) if (typeof copy[key] === 'string') copy[key] = new Date(copy[key] as string)
  return copy as T
}
const t = backup.tables
const rows = (name: string) => (t[name] ?? []).map(revive)
const counts: Record<string, number> = {}

await db.transaction(async (tx) => {
  // Integrantes: si el número ya existe con otro id, se usa el existente.
  const userId = new Map<string, string>()
  for (const user of rows('users') as (typeof users.$inferInsert)[]) {
    const inserted = await tx.insert(users).values(user).onConflictDoNothing().returning({ id: users.id })
    const existing = inserted[0] ?? (await tx.query.users.findFirst({ where: eq(users.phone, user.phone) }))
    userId.set(user.id!, existing!.id)
    counts.users = (counts.users ?? 0) + inserted.length
  }
  const mapUser = (id: unknown) => (id ? (userId.get(id as string) ?? null) : null)

  // Días: si el día ya existe ese año, se usa el existente.
  const meetingId = new Map<string, string>()
  for (const meeting of rows('meetings') as (typeof meetings.$inferInsert)[]) {
    const inserted = await tx.insert(meetings).values(meeting).onConflictDoNothing().returning({ id: meetings.id })
    const existing = inserted[0] ?? (await tx.query.meetings.findFirst({ where: and(eq(meetings.year, meeting.year), eq(meetings.day, meeting.day)) }))
    meetingId.set(meeting.id!, existing!.id)
    counts.meetings = (counts.meetings ?? 0) + inserted.length
  }

  const insertAll = async (name: string, table: Parameters<typeof tx.insert>[0], list: Row[]) => {
    if (!list.length) return
    const inserted = await tx.insert(table).values(list as never).onConflictDoNothing().returning()
    counts[name] = inserted.length
  }

  await insertAll('attendances', attendances, rows('attendances').map((row) => ({ ...row, meetingId: meetingId.get(row.meetingId as string), userId: mapUser(row.userId) })).filter((row) => row.meetingId && row.userId))
  await insertAll('feeSettings', feeSettings, rows('feeSettings'))
  await insertAll('feePayments', feePayments, rows('feePayments').map((row) => ({ ...row, userId: mapUser(row.userId), recordedById: mapUser(row.recordedById) })).filter((row) => row.userId))
  await insertAll('bingoSettings', bingoSettings, rows('bingoSettings'))
  await insertAll('bingos', bingos, rows('bingos').map((row) => ({ ...row, createdById: mapUser(row.createdById) })))
})

console.log('Respaldo restaurado. Registros agregados:', counts)
await pool.end()
