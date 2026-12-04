import { createApp } from './app.js'
import { env } from './config/env.js'
import { pool } from './db/index.js'

const app = createApp()

const server = app.listen(env.PORT, () => {
  console.log(`API de Novena Familiar escuchando en el puerto ${env.PORT} (${env.NODE_ENV})`)
  void describeDatabase()
})

/** Deja en los logs a qué base de datos se conectó y cuántos integrantes ve, para detectar si cambió. */
async function describeDatabase() {
  try {
    const { hostname, pathname } = new URL(env.DATABASE_URL)
    const { rows } = await pool.query<{ total: string; activos: string }>(
      "select count(*) as total, count(*) filter (where active) as activos from users",
    )
    console.log(`[bd] conectada a ${hostname}${pathname} · ${rows[0]?.total} integrantes (${rows[0]?.activos} activos)`)
  } catch (error) {
    console.error('[bd] no se pudo consultar la base de datos al iniciar:', error)
  }
}

async function shutdown() {
  server.close()
  await pool.end()
  process.exit(0)
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
