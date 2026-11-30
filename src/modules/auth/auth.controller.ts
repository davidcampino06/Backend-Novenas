import type { Request, Response } from 'express'
import { validate } from '../../utils/validate.js'
import { toPublicUser } from '../users/users.mapper.js'
import { loginSchema, registerSchema } from './auth.schemas.js'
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
