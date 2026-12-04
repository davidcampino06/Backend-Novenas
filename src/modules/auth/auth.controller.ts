import type { Request, Response } from 'express'
import { validate } from '../../utils/validate.js'
import { toPublicUser } from '../users/users.mapper.js'
import { changePasswordSchema, loginSchema, registerSchema } from './auth.schemas.js'
import * as authService from './auth.service.js'

export async function register(req: Request, res: Response) {
  const input = validate(registerSchema, req.body)
  res.status(201).json(await authService.register(input))
}

export async function login(req: Request, res: Response) {
  const input = validate(loginSchema, req.body)
  res.json(await authService.login(input))
}

export function me(req: Request, res: Response) {
  res.json({ user: toPublicUser(req.user!) })
}

export async function changePassword(req: Request, res: Response) {
  const input = validate(changePasswordSchema, req.body)
  await authService.changePassword(req.user!.id, input.currentPassword, input.newPassword)
  res.status(204).end()
}
