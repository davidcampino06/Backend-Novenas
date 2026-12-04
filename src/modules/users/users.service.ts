import bcrypt from 'bcryptjs'
import { asc, eq } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { type Avatar, type Role, type User, users } from '../../db/schema.js'
import { badRequest, forbidden, notFound } from '../../utils/http-error.js'
import { MAX_ADMINS, countAdmins, temporaryPassword } from '../auth/auth.service.js'
import { toPublicUser } from './users.mapper.js'

/** Los admins ven a todos (con teléfono); los participantes solo ven nombres de integrantes activos. */
export async function listUsers(viewer: User) {
  const isAdmin = viewer.role === 'admin'
  const rows = await db.query.users.findMany({
    where: isAdmin ? undefined : eq(users.active, true),
    orderBy: [asc(users.createdAt)],
  })
  return rows.map((user) => toPublicUser(user, { includePhone: isAdmin }))
}

export async function updateUser(viewer: User, userId: string, changes: { active?: boolean; role?: Role }) {
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) })
  if (!user) throw notFound('Integrante no encontrado.')

  if (user.id === viewer.id && changes.active === false) throw badRequest('No puedes desactivar tu propia cuenta.')

  if (changes.role && changes.role !== user.role) {
    const admins = await countAdmins()
    if (changes.role === 'admin' && admins >= MAX_ADMINS) throw forbidden('Solo puede haber dos administradores.')
    if (changes.role === 'participant' && admins <= 1) throw badRequest('Debe quedar al menos un administrador.')
  }

  const [updated] = await db.update(users).set(changes).where(eq(users.id, userId)).returning()
  return toPublicUser(updated!)
}

/** Elimina un integrante y, en cascada, sus asistencias y pagos. Los bingos que registró se conservan. */
export async function deleteUser(viewer: User, userId: string) {
  if (userId === viewer.id) throw badRequest('No puedes eliminar tu propia cuenta.')
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) })
  if (!user) throw notFound('Integrante no encontrado.')
  if (user.role === 'admin' && (await countAdmins()) <= 1) throw badRequest('Debe quedar al menos un administrador.')
  await db.delete(users).where(eq(users.id, userId))
}

export async function updateAvatar(userId: string, avatar: Avatar | null) {
  const [updated] = await db.update(users).set({ avatar }).where(eq(users.id, userId)).returning()
  return toPublicUser(updated!)
}

/** Un admin genera una contraseña temporal para alguien que no puede entrar (y de paso lo reactiva). */
export async function resetPassword(viewer: User, userId: string) {
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) })
  if (!user) throw notFound('Integrante no encontrado.')
  const password = temporaryPassword()
  await db.update(users).set({ passwordHash: await bcrypt.hash(password, 10), active: true }).where(eq(users.id, userId))
  console.info(`[usuarios] ${viewer.name} restableció la contraseña de ${user.name}`)
  return { password, user: toPublicUser({ ...user, active: true }, { includePhone: true }) }
}
