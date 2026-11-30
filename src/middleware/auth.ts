import { eq } from 'drizzle-orm'
import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { db } from '../db/index.js'
import { users } from '../db/schema.js'
import { forbidden, unauthorized } from '../utils/http-error.js'

type TokenPayload = { sub: string }

/**
 * Verifica el token y carga el usuario desde la base de datos en cada petición.
 * Así, si un admin desactiva una cuenta o cambia su rol, el cambio aplica de inmediato
 * (no se confía en el rol guardado dentro del token).
 */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) throw unauthorized()

  let payload: TokenPayload
  try {
    payload = jwt.verify(token, env.JWT_SECRET) as TokenPayload
  } catch {
    throw unauthorized()
  }

  const user = await db.query.users.findFirst({ where: eq(users.id, payload.sub) })
  if (!user || !user.active) throw unauthorized('La cuenta no está disponible.')

  req.user = user
  next()
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role !== 'admin') throw forbidden()
  next()
}

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] })
}
