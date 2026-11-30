import bcrypt from 'bcryptjs'
import { count, eq } from 'drizzle-orm'
import { timingSafeEqual } from 'node:crypto'
import { env } from '../../config/env.js'
import { db } from '../../db/index.js'
import { users } from '../../db/schema.js'
import { signToken } from '../../middleware/auth.js'
import { conflict, forbidden, unauthorized } from '../../utils/http-error.js'
import { toPublicUser } from '../users/users.mapper.js'
import type { LoginInput, RegisterInput } from './auth.schemas.js'

export const MAX_ADMINS = 2

function isValidAdminCode(code: string): boolean {
  if (!code) return false
  const given = Buffer.from(code)
  const expected = Buffer.from(env.ADMIN_INVITE_CODE)
  return given.length === expected.length && timingSafeEqual(given, expected)
}

export async function countAdmins(): Promise<number> {
  const [row] = await db.select({ value: count() }).from(users).where(eq(users.role, 'admin'))
  return row?.value ?? 0
}

export async function register(input: RegisterInput) {
  const existing = await db.query.users.findFirst({ where: eq(users.phone, input.phone) })
  if (existing) throw conflict('Ya existe una cuenta con ese número de teléfono.')

  const wantsAdmin = isValidAdminCode(input.adminCode)
  if (input.adminCode && !wantsAdmin) throw forbidden('El código de administrador no es válido.')
  if (wantsAdmin && (await countAdmins()) >= MAX_ADMINS) throw forbidden('Ya existen los dos administradores permitidos.')

  const [user] = await db
    .insert(users)
    .values({
      name: input.name,
      phone: input.phone,
      passwordHash: await bcrypt.hash(input.password, 10),
      role: wantsAdmin ? 'admin' : 'participant',
    })
    .returning()

  return { token: signToken(user!.id), user: toPublicUser(user!) }
}

export async function login(input: LoginInput) {
  const user = await db.query.users.findFirst({ where: eq(users.phone, input.phone) })
  const valid = user && user.active && (await bcrypt.compare(input.password, user.passwordHash))
  if (!valid) throw unauthorized('Teléfono o contraseña incorrectos.')
  return { token: signToken(user.id), user: toPublicUser(user) }
}
