import bcrypt from 'bcryptjs'
import { count, eq } from 'drizzle-orm'
import { randomInt, timingSafeEqual } from 'node:crypto'
import { env } from '../../config/env.js'
import { db } from '../../db/index.js'
import { users } from '../../db/schema.js'
import { signToken } from '../../middleware/auth.js'
import { badRequest, conflict, forbidden, unauthorized } from '../../utils/http-error.js'
import { toPublicUser } from '../users/users.mapper.js'
import type { LoginInput, RegisterInput } from './auth.schemas.js'
import { maskPhone } from '../../utils/phone.js'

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

/**
 * Compara la contraseña tal cual y, si no coincide, sin espacios al inicio/final
 * (el teclado del celular a veces agrega uno sin que se vea).
 */
export async function passwordMatches(password: string, hash: string): Promise<boolean> {
  if (await bcrypt.compare(password, hash)) return true
  const trimmed = password.trim()
  return trimmed !== password && trimmed.length > 0 && bcrypt.compare(trimmed, hash)
}

/** Deja en los logs del servidor por qué falló un ingreso (nunca la contraseña). */
function logFailedLogin(reason: string, phone: string) {
  console.warn(`[login] fallido · ${reason} · tel ${maskPhone(phone)} · ${new Date().toISOString()}`)
}

export async function login(input: LoginInput) {
  // Por si algún número quedó guardado con el indicativo 57 antes de normalizarlo.
  const user =
    (await db.query.users.findFirst({ where: eq(users.phone, input.phone) })) ??
    (input.phone.length === 10 ? await db.query.users.findFirst({ where: eq(users.phone, `57${input.phone}`) }) : undefined)
  if (!user) {
    logFailedLogin('el número no está registrado', input.phone)
    throw unauthorized(`No hay ninguna cuenta con el número ${input.phone}. Revisa que esté bien escrito o regístrate.`)
  }
  if (!(await passwordMatches(input.password, user.passwordHash))) {
    logFailedLogin('contraseña incorrecta', input.phone)
    throw unauthorized('La contraseña no es correcta. Toca el ojito para revisar lo que escribiste.')
  }
  if (!user.active) {
    logFailedLogin('cuenta desactivada', input.phone)
    throw forbidden('Tu cuenta está desactivada. Pídele a un administrador que la active en Familia.')
  }
  return { token: signToken(user.id), user: toPublicUser(user) }
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) })
  if (!user || !(await passwordMatches(currentPassword, user.passwordHash))) throw badRequest('La contraseña actual no es correcta.')
  await db.update(users).set({ passwordHash: await bcrypt.hash(newPassword, 10) }).where(eq(users.id, userId))
}

/** Contraseña temporal fácil de dictar: 6 dígitos. */
export function temporaryPassword(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0')
}
