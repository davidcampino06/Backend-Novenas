import type { Request, Response } from 'express'
import { z } from 'zod'
import { currentNovenaYear } from '../../utils/novena-dates.js'
import { validate } from '../../utils/validate.js'
import * as meetingsService from './meetings.service.js'

export const dayParam = z.object({ day: z.coerce.number().int().min(1, 'El día debe estar entre 1 y 9.').max(9, 'El día debe estar entre 1 y 9.') })

const updateMeetingSchema = z.object({
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'La hora debe tener formato HH:MM.').optional(),
  place: z.string().trim().min(1, 'El lugar no puede quedar vacío.').max(120, 'El lugar es muy largo.').optional(),
  host: z.string().trim().min(1, 'El responsable no puede quedar vacío.').max(120, 'El responsable es muy largo.').optional(),
  notes: z.string().trim().max(500, 'Las indicaciones son muy largas.').optional(),
  address: z.string().trim().max(200, 'La dirección es muy larga.').optional(),
})

export async function list(_req: Request, res: Response) {
  res.json({ meetings: await meetingsService.listMeetings(currentNovenaYear()) })
}

export async function update(req: Request, res: Response) {
  const { day } = validate(dayParam, req.params)
  const changes = validate(updateMeetingSchema, req.body)
  res.json({ meeting: await meetingsService.updateMeeting(currentNovenaYear(), day, changes) })
}
