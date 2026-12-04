import { Router } from 'express'
import { requireAdmin, requireAuth } from '../../middleware/auth.js'
import * as controller from './users.controller.js'

export const usersRouter = Router()

usersRouter.use(requireAuth)
usersRouter.get('/', controller.list)
usersRouter.put('/me/avatar', controller.updateMyAvatar)
usersRouter.patch('/:id', requireAdmin, controller.update)
usersRouter.post('/:id/reset-password', requireAdmin, controller.resetPassword)
usersRouter.delete('/:id', requireAdmin, controller.remove)
