import type { Request, Response } from 'express'
import { z } from 'zod'
import { validate } from '../../utils/validate.js'
import * as usersService from './users.service.js'

const idParam = z.object({ id: z.uuid('Integrante no válido.') })
const updateUserSchema = z
  .object({ active: z.boolean().optional(), role: z.enum(['admin', 'participant'], { error: 'Rol no válido.' }).optional() })
  .refine((data) => data.active !== undefined || data.role !== undefined, 'No hay cambios para guardar.')

export async function list(req: Request, res: Response) {
  res.json({ users: await usersService.listUsers(req.user!) })
}

export async function update(req: Request, res: Response) {
  const { id } = validate(idParam, req.params)
  const changes = validate(updateUserSchema, req.body)
  res.json({ user: await usersService.updateUser(req.user!, id, changes) })
}
