import { Router } from 'express'
import { requireAdmin, requireAuth } from '../../middleware/auth.js'
import * as controller from './bingos.controller.js'

export const bingosRouter = Router()

bingosRouter.use(requireAuth)
bingosRouter.get('/', controller.list)
bingosRouter.post('/', requireAdmin, controller.create)
bingosRouter.put('/goal', requireAdmin, controller.updateGoal)
bingosRouter.delete('/:id', requireAdmin, controller.remove)
