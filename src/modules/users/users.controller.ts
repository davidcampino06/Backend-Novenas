import type { Request, Response } from 'express'
import { z } from 'zod'
import { AVATAR_STYLES } from '../../db/schema.js'
import { validate } from '../../utils/validate.js'
import * as usersService from './users.service.js'

const idParam = z.object({ id: z.uuid('Integrante no válido.') })
const updateUserSchema = z
  .object({ active: z.boolean().optional(), role: z.enum(['admin', 'participant'], { error: 'Rol no válido.' }).optional() })
  .refine((data) => data.active !== undefined || data.role !== undefined, 'No hay cambios para guardar.')

const avatarSchema = z
  .object({
    style: z.enum(AVATAR_STYLES, { error: 'Estilo de avatar no válido.' }),
    seed: z.string().trim().min(1).max(40, 'La semilla es muy larga.'),
    bg: z.string().regex(/^[0-9a-fA-F]{6}$/, 'Color no válido.'),
    hat: z.boolean(),
  })
  .nullable()

export async function list(req: Request, res: Response) {
  res.json({ users: await usersService.listUsers(req.user!) })
}

export async function update(req: Request, res: Response) {
  const { id } = validate(idParam, req.params)
  const changes = validate(updateUserSchema, req.body)
  res.json({ user: await usersService.updateUser(req.user!, id, changes) })
}

export async function remove(req: Request, res: Response) {
  const { id } = validate(idParam, req.params)
  await usersService.deleteUser(req.user!, id)
  res.status(204).end()
}

export async function updateMyAvatar(req: Request, res: Response) {
  const avatar = validate(avatarSchema, req.body?.avatar ?? null)
  res.json({ user: await usersService.updateAvatar(req.user!.id, avatar) })
}
