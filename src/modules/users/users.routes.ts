import { Router } from 'express'
import { requireAdmin, requireAuth } from '../../middleware/auth.js'
import * as controller from './users.controller.js'

export const usersRouter = Router()

usersRouter.use(requireAuth)
usersRouter.get('/', controller.list)
usersRouter.patch('/:id', requireAdmin, controller.update)
