import type { User } from '../../db/schema.js'

/** Datos del usuario que se pueden enviar al frontend (nunca el hash de la contraseña). */
export function toPublicUser(user: User, options: { includePhone: boolean } = { includePhone: true }) {
  return {
    id: user.id,
    name: user.name,
    role: user.role,
    active: user.active,
    avatar: user.avatar ?? null,
    ...(options.includePhone ? { phone: user.phone } : {}),
  }
}

export type PublicUser = ReturnType<typeof toPublicUser>
