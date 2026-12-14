import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { sql } from 'drizzle-orm'
import { env } from './config/env.js'
import { db } from './db/index.js'
import { errorHandler, notFoundHandler } from './middleware/error-handler.js'
import { attendanceRouter } from './modules/attendance/attendance.routes.js'
import { backupRouter } from './modules/backup/backup.routes.js'
import { authRouter } from './modules/auth/auth.routes.js'
import { bingosRouter } from './modules/bingos/bingos.routes.js'
import { feesRouter } from './modules/fees/fees.routes.js'
import { meetingsRouter } from './modules/meetings/meetings.routes.js'
import { pushRouter, remindersRouter } from './modules/push/push.routes.js'
import { usersRouter } from './modules/users/users.routes.js'
import { dataVersion, syncRouter } from './modules/sync/data-version.js'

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
      // Para que la app pueda leer la versión de los datos en cada respuesta.
      exposedHeaders: ['X-Data-Version'],
    }),
  )
  app.use(express.json({ limit: '50kb' }))
  app.use(dataVersion)

  // Revisión de salud: además de responder, confirma que la base de datos tiene integrantes.
  // Si está vacía (p. ej. DATABASE_URL apunta a otra base), responde 503 para que el monitor avise.
  app.get('/api/health', async (_req, res) => {
    const result = await db.execute<{ hay: boolean }>(sql`select exists(select 1 from users) as hay`)
    if (!result.rows[0]?.hay) {
      res.status(503).json({ status: 'error', message: 'La base de datos no tiene integrantes.' })
      return
    }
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
  app.use('/api/backup', backupRouter)
  app.use('/api/sync', syncRouter)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
