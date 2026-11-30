// Aplica las migraciones pendientes de la carpeta /drizzle.
// Local: npm run db:migrate   ·   Producción: npm run db:migrate:prod
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { db, pool } from './index.js'

try {
  await migrate(db, { migrationsFolder: './drizzle' })
  console.log('Migraciones aplicadas.')
} catch (error) {
  console.error('Error aplicando migraciones:', error)
  process.exitCode = 1
} finally {
  await pool.end()
}
