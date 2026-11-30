import { and, eq, inArray } from 'drizzle-orm'
import * as webpush from 'web-push'
import { env } from '../../config/env.js'
import { db } from '../../db/index.js'
import { meetings, pushSubscriptions, users } from '../../db/schema.js'
import { HttpError } from '../../utils/http-error.js'
import { currentNovenaYear, todayInNovenaTimezone } from '../../utils/novena-dates.js'

export const pushEnabled = Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY)
if (pushEnabled) webpush.setVapidDetails(env.VAPID_SUBJECT, env.VAPID_PUBLIC_KEY!, env.VAPID_PRIVATE_KEY!)

function requirePush() {
  if (!pushEnabled) throw new HttpError(503, 'Las notificaciones aún no están configuradas en el servidor.')
}

export async function subscribe(userId: string, sub: { endpoint: string; keys: { p256dh: string; auth: string } }) {
  requirePush()
  await db
    .insert(pushSubscriptions)
    .values({ userId, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth })
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: { userId, p256dh: sub.keys.p256dh, auth: sub.keys.auth, updatedAt: new Date() } })
}

export async function unsubscribe(userId: string, endpoint: string) {
  await db.delete(pushSubscriptions).where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, endpoint)))
}

type Payload = { title: string; body: string; url?: string; tag?: string }

/** Envía una notificación a todas las suscripciones de los usuarios indicados. Borra las que ya no existen. */
export async function sendToUsers(userIds: string[], payload: Payload) {
  requirePush()
  if (userIds.length === 0) return { sent: 0, removed: 0 }
  const subs = await db.select().from(pushSubscriptions).where(inArray(pushSubscriptions.userId, userIds))
  let sent = 0
  const gone: string[] = []
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify(payload), { TTL: 60 * 60 * 6 })
        sent++
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode
        if (status === 404 || status === 410) gone.push(sub.id)
        else console.error('Error enviando notificación:', status ?? error)
      }
    }),
  )
  if (gone.length) await db.delete(pushSubscriptions).where(inArray(pushSubscriptions.id, gone))
  return { sent, removed: gone.length }
}

const formatTime = (time: string) => {
  const [h = 0, m = 0] = time.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`
}

/** Recordatorio diario: el día anterior a la novena y cada uno de los 9 días. */
export async function runDailyReminder() {
  requirePush()
  const today = todayInNovenaTimezone()
  const year = currentNovenaYear()
  const active = await db.select({ id: users.id }).from(users).where(eq(users.active, true))
  const ids = active.map((user) => user.id)

  if (today === `${year}-12-15`) {
    return { kind: 'previo', ...(await sendToUsers(ids, { title: '🎄 ¡Mañana empieza la novena!', body: 'Revisa dónde es el primer encuentro y confirma si vas.', url: '/calendario', tag: 'novena' })) }
  }
  const meeting = await db.query.meetings.findFirst({ where: and(eq(meetings.year, year), eq(meetings.date, today)) })
  if (!meeting) return { kind: 'sin-novena', sent: 0, removed: 0 }
  return {
    kind: `dia-${meeting.day}`,
    ...(await sendToUsers(ids, {
      title: `🕯️ Hoy es el día ${meeting.day} de la novena`,
      body: `${meeting.place} · ${formatTime(meeting.time)} · Recibe: ${meeting.host}`,
      url: '/calendario',
      tag: 'novena',
    })),
  }
}
