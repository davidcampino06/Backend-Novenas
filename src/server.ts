import { createApp } from './app.js'
import { env } from './config/env.js'
import { pool } from './db/index.js'

const app = createApp()

const server = app.listen(env.PORT, () => {
  console.log(`API de Novena Familiar escuchando en el puerto ${env.PORT} (${env.NODE_ENV})`)
})

async function shutdown() {
  server.close()
  await pool.end()
  process.exit(0)
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
