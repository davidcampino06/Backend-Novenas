import type { Request, Response } from 'express'
import { z } from 'zod'
import { currentNovenaYear } from '../../utils/novena-dates.js'
import { validate } from '../../utils/validate.js'
import { dayParam } from '../meetings/meetings.controller.js'
import * as attendanceService from './attendance.service.js'

const statusSchema = z.object({ status: z.enum(['attending', 'not_attending', 'pending'], { error: 'Estado de asistencia no válido.' }) })

export async function getMine(req: Request, res: Response) {
  const { day } = validate(dayParam, req.params)
  res.json({ status: await attendanceService.getMyStatus(currentNovenaYear(), day, req.user!.id) })
}

export async function setMine(req: Request, res: Response) {
  const { day } = validate(dayParam, req.params)
  const { status } = validate(statusSchema, req.body)
  res.json({ status: await attendanceService.setMyStatus(currentNovenaYear(), day, req.user!.id, status) })
}

export async function listDay(req: Request, res: Response) {
  const { day } = validate(dayParam, req.params)
  res.json({ attendance: await attendanceService.listForDay(currentNovenaYear(), day) })
}

export async function summary(_req: Request, res: Response) {
  res.json({ summary: await attendanceService.summary(currentNovenaYear()) })
}

export async function medals(_req: Request, res: Response) {
  res.json({ nights: await attendanceService.nightsByUser(currentNovenaYear()) })
}
