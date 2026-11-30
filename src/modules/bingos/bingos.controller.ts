import type { Request, Response } from 'express'
import { z } from 'zod'
import { currentNovenaYear } from '../../utils/novena-dates.js'
import { validate } from '../../utils/validate.js'
import * as bingosService from './bingos.service.js'

const createBingoSchema = z.object({
  number: z.string({ error: 'Indica el número o nombre del bingo.' }).trim().min(1, 'Indica el número o nombre del bingo.').max(40, 'El nombre es muy largo.'),
  date: z.iso.date('La fecha no es válida.'),
  amount: z.coerce.number({ error: 'El valor debe ser un número.' }).int('El valor debe ser un número entero.').positive('El valor recaudado debe ser mayor que cero.').max(100_000_000, 'El valor es demasiado alto.'),
  notes: z.string().trim().max(300, 'Las observaciones son muy largas.').optional().default(''),
})
const idParam = z.object({ id: z.uuid('Bingo no válido.') })
const goalSchema = z.object({
  goal: z.coerce.number({ error: 'La meta debe ser un número.' }).int('La meta debe ser un número entero.').positive('La meta debe ser mayor que cero.').max(1_000_000_000, 'La meta es demasiado alta.'),
})

export async function list(_req: Request, res: Response) {
  res.json(await bingosService.listBingos(currentNovenaYear()))
}

export async function create(req: Request, res: Response) {
  const data = validate(createBingoSchema, req.body)
  const year = currentNovenaYear()
  const bingo = await bingosService.createBingo(year, data, req.user!.id)
  const { total } = await bingosService.listBingos(year)
  res.status(201).json({ bingo, total })
}

export async function remove(req: Request, res: Response) {
  const { id } = validate(idParam, req.params)
  const year = currentNovenaYear()
  await bingosService.deleteBingo(year, id)
  const { total } = await bingosService.listBingos(year)
  res.json({ total })
}

export async function updateGoal(req: Request, res: Response) {
  const { goal } = validate(goalSchema, req.body)
  res.json({ goal: await bingosService.setGoal(currentNovenaYear(), goal) })
}
