import { and, count, eq, lte } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { type AttendanceStatus, attendances, meetings, users } from '../../db/schema.js'
import { todayInNovenaTimezone } from '../../utils/novena-dates.js'
import { ensureMeetings, getMeeting } from '../meetings/meetings.service.js'

export async function getMyStatus(year: number, day: number, userId: string): Promise<AttendanceStatus> {
  const meeting = await getMeeting(year, day)
  const record = await db.query.attendances.findFirst({ where: and(eq(attendances.meetingId, meeting.id), eq(attendances.userId, userId)) })
  return record?.status ?? 'pending'
}

export async function setMyStatus(year: number, day: number, userId: string, status: AttendanceStatus) {
  const meeting = await getMeeting(year, day)
  await db
    .insert(attendances)
    .values({ meetingId: meeting.id, userId, status })
    .onConflictDoUpdate({ target: [attendances.meetingId, attendances.userId], set: { status, updatedAt: new Date() } })
  return status
}

export async function listForDay(year: number, day: number) {
  const meeting = await getMeeting(year, day)
  return db
    .select({ userId: attendances.userId, status: attendances.status, updatedAt: attendances.updatedAt })
    .from(attendances)
    .where(eq(attendances.meetingId, meeting.id))
}

/** Cuántas personas (activas) confirmaron o rechazaron cada día. Visible para todos. */
export async function summary(year: number) {
  await ensureMeetings(year)
  const rows = await db
    .select({ day: meetings.day, status: attendances.status, total: count() })
    .from(attendances)
    .innerJoin(meetings, eq(attendances.meetingId, meetings.id))
    .innerJoin(users, eq(attendances.userId, users.id))
    .where(and(eq(meetings.year, year), eq(users.active, true)))
    .groupBy(meetings.day, attendances.status)
  return Array.from({ length: 9 }, (_, index) => {
    const day = index + 1
    const of = (status: AttendanceStatus) => rows.find((row) => row.day === day && row.status === status)?.total ?? 0
    return { day, attending: of('attending'), notAttending: of('not_attending') }
  })
}

/** Noches a las que cada integrante confirmó asistencia y que ya pasaron (o son hoy). Sirve para las medallas. */
export async function nightsByUser(year: number) {
  const rows = await db
    .select({ userId: attendances.userId, nights: count() })
    .from(attendances)
    .innerJoin(meetings, eq(attendances.meetingId, meetings.id))
    .where(and(eq(meetings.year, year), eq(attendances.status, 'attending'), lte(meetings.date, todayInNovenaTimezone())))
    .groupBy(attendances.userId)
  return rows
}
