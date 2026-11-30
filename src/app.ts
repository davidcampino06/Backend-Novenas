import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { sql } from 'drizzle-orm'
import { env } from './config/env.js'
import { db } from './db/index.js'
import { errorHandler, notFoundHandler } from './middleware/error-handler.js'
import { attendanceRouter } from './modules/attendance/attendance.routes.js'
import { authRouter } from './modules/auth/auth.routes.js'
import { bingosRouter } from './modules/bingos/bingos.routes.js'
import { feesRouter } from './modules/fees/fees.routes.js'
import { meetingsRouter } from './modules/meetings/meetings.routes.js'
import { pushRouter, remindersRouter } from './modules/push/push.routes.js'
import { usersRouter } from './modules/users/users.routes.js'

export function createApp() {
  const app = express()

  // Render, Railway, etc. ponen un proxy delante; esto hace que el rate limit vea la IP real.
  app.set('trust proxy', 1)
  app.use(helmet())
  app.use(
    cors({
      origin(origin, callback) {
        // Peticiones sin origen (curl, apps móviles, health checks) o de un origen permitido.
        if (!origin || env.allowedOrigins.includes(origin)) return callback(null, true)
        callback(null, false)
      },
    }),
  )
  app.use(express.json({ limit: '50kb' }))

  app.get('/api/health', async (_req, res) => {
    await db.execute(sql`select 1`)
    res.json({ status: 'ok' })
  })

  app.use('/api/auth', authRouter)
  app.use('/api/users', usersRouter)
  app.use('/api/meetings', meetingsRouter)
  app.use('/api/attendance', attendanceRouter)
  app.use('/api/fees', feesRouter)
  app.use('/api/bingos', bingosRouter)
  app.use('/api/push', pushRouter)
  app.use('/api/reminders', remindersRouter)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
