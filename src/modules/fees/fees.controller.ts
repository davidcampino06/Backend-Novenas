import type { Request, Response } from 'express'
import { z } from 'zod'
import { currentNovenaYear } from '../../utils/novena-dates.js'
import { validate } from '../../utils/validate.js'
import * as feesService from './fees.service.js'

const amountSchema = z.object({
  amount: z.coerce.number({ error: 'El valor de la cuota debe ser un número.' }).int('El valor debe ser un número entero.').positive('El valor de la cuota debe ser mayor que cero.').max(10_000_000, 'El valor es demasiado alto.'),
})
const paymentParams = z.object({ userId: z.uuid('Integrante no válido.') })
const paymentSchema = z.object({ paid: z.boolean({ error: 'Indica si la cuota fue pagada.' }) })

export async function get(_req: Request, res: Response) {
  res.json({ fees: await feesService.getFees(currentNovenaYear()) })
}

export async function updateAmount(req: Request, res: Response) {
  const { amount } = validate(amountSchema, req.body)
  res.json({ fees: await feesService.setAmount(currentNovenaYear(), amount) })
}

export async function updatePayment(req: Request, res: Response) {
  const { userId } = validate(paymentParams, req.params)
  const { paid } = validate(paymentSchema, req.body)
  res.json({ fees: await feesService.setPayment(currentNovenaYear(), userId, paid, req.user!.id) })
}
