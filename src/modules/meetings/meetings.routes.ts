import { Router } from 'express'
import { requireAdmin, requireAuth } from '../../middleware/auth.js'
import * as controller from './meetings.controller.js'

export const meetingsRouter = Router()

meetingsRouter.use(requireAuth)
meetingsRouter.get('/', controller.list)
meetingsRouter.patch('/:day', requireAdmin, controller.update)
