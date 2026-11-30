import { and, asc, eq } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { meetings } from '../../db/schema.js'
import { NOVENA_DAYS, novenaDate } from '../../utils/novena-dates.js'
import { notFound } from '../../utils/http-error.js'

/** Crea los nueve encuentros del año si aún no existen. Las fechas siempre son 16–24 de diciembre. */
export async function ensureMeetings(year: number) {
  const values = Array.from({ length: NOVENA_DAYS }, (_, index) => ({ year, day: index + 1, date: novenaDate(year, index + 1) }))
  await db.insert(meetings).values(values).onConflictDoNothing({ target: [meetings.year, meetings.day] })
}

export async function listMeetings(year: number) {
  await ensureMeetings(year)
  return db.select().from(meetings).where(eq(meetings.year, year)).orderBy(asc(meetings.day))
}

export async function getMeeting(year: number, day: number) {
  await ensureMeetings(year)
  const meeting = await db.query.meetings.findFirst({ where: and(eq(meetings.year, year), eq(meetings.day, day)) })
  if (!meeting) throw notFound('Encuentro no encontrado.')
  return meeting
}

export async function updateMeeting(year: number, day: number, changes: { time?: string; place?: string; host?: string; notes?: string; address?: string }) {
  await getMeeting(year, day)
  const [updated] = await db
    .update(meetings)
    .set(changes)
    .where(and(eq(meetings.year, year), eq(meetings.day, day)))
    .returning()
  return updated!
}
