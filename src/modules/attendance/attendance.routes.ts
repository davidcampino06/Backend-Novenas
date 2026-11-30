import { Router } from 'express'
import { requireAdmin, requireAuth } from '../../middleware/auth.js'
import * as controller from './attendance.controller.js'

export const attendanceRouter = Router()

attendanceRouter.use(requireAuth)
attendanceRouter.get('/summary', controller.summary)
attendanceRouter.get('/medals', controller.medals)
attendanceRouter.get('/:day/me', controller.getMine)
attendanceRouter.patch('/:day/me', controller.setMine)
attendanceRouter.get('/:day', requireAdmin, controller.listDay)
