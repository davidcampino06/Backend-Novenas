import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { requireAuth } from '../../middleware/auth.js'
import * as controller from './auth.controller.js'

// Limita intentos de login/registro para evitar ataques de fuerza bruta.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Demasiados intentos. Espera unos minutos e intenta de nuevo.' },
})

export const authRouter = Router()

authRouter.post('/register', authLimiter, controller.register)
authRouter.post('/login', authLimiter, controller.login)
authRouter.get('/me', requireAuth, controller.me)
authRouter.put('/password', requireAuth, authLimiter, controller.changePassword)
