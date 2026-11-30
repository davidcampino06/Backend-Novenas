import { z } from 'zod'
import { normalizePhone } from '../../utils/phone.js'

const phone = z
  .string({ error: 'El teléfono es obligatorio.' })
  .transform(normalizePhone)
  .refine((value) => value.length >= 7 && value.length <= 15, 'Ingresa un teléfono válido.')

export const registerSchema = z.object({
  name: z.string({ error: 'El nombre es obligatorio.' }).trim().min(2, 'El nombre es obligatorio.').max(80, 'El nombre es muy largo.'),
  phone,
  password: z.string({ error: 'La contraseña es obligatoria.' }).min(6, 'La contraseña debe tener mínimo 6 caracteres.').max(72, 'La contraseña es muy larga.'),
  adminCode: z.string().trim().optional().default(''),
})

export const loginSchema = z.object({
  phone,
  password: z.string({ error: 'La contraseña es obligatoria.' }).min(1, 'La contraseña es obligatoria.'),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
