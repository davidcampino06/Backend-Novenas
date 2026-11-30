import { drizzle } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import { env } from '../config/env.js'
import * as schema from './schema.js'

/**
 * Las bases de datos en la nube (Neon, Render, Supabase…) exigen conexión cifrada.
 * Si la URL no es local, se activa SSL aunque falte `?sslmode=require` en la URL.
 */
function needsSsl(connectionString: string): boolean {
  try {
    const { hostname } = new URL(connectionString)
    return !['localhost', '127.0.0.1', '::1'].includes(hostname)
  } catch {
    return false
  }
}

export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  ssl: needsSsl(env.DATABASE_URL) ? { rejectUnauthorized: true } : undefined,
  max: 5,
})

export const db = drizzle(pool, { schema })
