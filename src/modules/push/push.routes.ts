import { eq } from 'drizzle-orm'
import { Router, type Request, type Response } from 'express'
import { timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import { env } from '../../config/env.js'
import { db } from '../../db/index.js'
import { users } from '../../db/schema.js'
import { requireAdmin, requireAuth } from '../../middleware/auth.js'
import { HttpError, unauthorized } from '../../utils/http-error.js'
import { validate } from '../../utils/validate.js'
import * as pushService from './push.service.js'

const subscriptionSchema = z.object({
  endpoint: z.url('Suscripción no válida.').max(600),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
})

export const pushRouter = Router()

pushRouter.get('/public-key', (_req: Request, res: Response) => {
  res.json({ key: pushService.pushEnabled ? env.VAPID_PUBLIC_KEY : null })
})

pushRouter.post('/subscribe', requireAuth, async (req: Request, res: Response) => {
  await pushService.subscribe(req.user!.id, validate(subscriptionSchema, req.body))
  res.status(201).json({ ok: true })
})

pushRouter.post('/unsubscribe', requireAuth, async (req: Request, res: Response) => {
  const { endpoint } = validate(z.object({ endpoint: z.string().min(1) }), req.body)
  await pushService.unsubscribe(req.user!.id, endpoint)
  res.json({ ok: true })
})

/** Prueba: envía una notificación a mis dispositivos. */
pushRouter.post('/test', requireAuth, async (req: Request, res: Response) => {
  const result = await pushService.sendToUsers([req.user!.id], { title: '🔔 ¡Funciona!', body: 'Así te llegarán los recordatorios de la novena.', url: '/' })
  res.json(result)
})

/** Admin: envía un aviso a toda la familia. */
pushRouter.post('/broadcast', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const { title, body } = validate(z.object({ title: z.string().trim().min(1).max(60), body: z.string().trim().min(1).max(160) }), req.body)
  const active = await db.select({ id: users.id }).from(users).where(eq(users.active, true))
  res.json(await pushService.sendToUsers(active.map((user) => user.id), { title, body, url: '/' }))
})

/** Lo llama un programador externo (GitHub Actions) una vez al día. */
export const remindersRouter = Router()
remindersRouter.post('/run', async (req: Request, res: Response) => {
  if (!env.REMINDER_SECRET) throw new HttpError(503, 'REMINDER_SECRET no está configurado.')
  const given = Buffer.from(String(req.headers['x-reminder-secret'] ?? ''))
  const expected = Buffer.from(env.REMINDER_SECRET)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) throw unauthorized('Clave de recordatorio incorrecta.')
  res.json(await pushService.runDailyReminder())
})
