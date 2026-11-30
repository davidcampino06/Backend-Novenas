import { Router } from 'express'
import { requireAdmin, requireAuth } from '../../middleware/auth.js'
import * as controller from './fees.controller.js'

export const feesRouter = Router()

feesRouter.use(requireAuth)
feesRouter.get('/', controller.get)
feesRouter.patch('/', requireAdmin, controller.updateAmount)
feesRouter.put('/payments/:userId', requireAdmin, controller.updatePayment)
