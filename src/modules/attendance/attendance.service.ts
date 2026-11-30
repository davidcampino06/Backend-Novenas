import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { type AttendanceStatus, attendances } from '../../db/schema.js'
import { getMeeting } from '../meetings/meetings.service.js'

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
