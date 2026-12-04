import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { requireAuth } from '../../middleware/auth.js'
import { normalizePhone } from '../../utils/phone.js'
import * as controller from './auth.controller.js'

const message = { message: 'Demasiados intentos. Espera unos minutos e intenta de nuevo.' }

/**
 * Límite por red (IP). Generoso, porque en una casa todos los celulares del mismo WiFi
 * salen con la misma IP y se registran a la vez.
 */
const networkLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message,
})

/**
 * Límite por número de celular: solo cuenta los intentos FALLIDOS de entrar a esa cuenta.
 * Es lo que de verdad evita que alguien adivine una contraseña, sin afectar a los demás.
 */
const accountLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => `tel:${normalizePhone(req.body?.phone)}`,
  message: { message: 'Demasiados intentos fallidos con este número. Espera 15 minutos y vuelve a intentar; si no recuerdas la contraseña, pídele una nueva a un administrador.' },
})

export const authRouter = Router()

authRouter.post('/register', networkLimiter, controller.register)
authRouter.post('/login', networkLimiter, accountLimiter, controller.login)
authRouter.get('/me', requireAuth, controller.me)
authRouter.put('/password', requireAuth, networkLimiter, controller.changePassword)
