import { z } from 'zod'
import { normalizePhone } from '../../utils/phone.js'

const phone = z
  .string({ error: 'El teléfono es obligatorio.' })
  .transform(normalizePhone)
  .refine((value) => value.length >= 7 && value.length <= 15, 'Ingresa un teléfono válido.')

/** Contraseña nueva: sin espacios al inicio o al final, de 6 a 15 caracteres. */
export const newPassword = z
  .string({ error: 'La contraseña es obligatoria.' })
  .trim()
  .min(6, 'La contraseña debe tener mínimo 6 caracteres.')
  .max(15, 'La contraseña puede tener máximo 15 caracteres.')

export const registerSchema = z.object({
  name: z.string({ error: 'El nombre es obligatorio.' }).trim().min(2, 'El nombre es obligatorio.').max(40, 'El nombre puede tener máximo 40 caracteres.'),
  phone,
  password: newPassword,
  adminCode: z.string().trim().optional().default(''),
})

export const loginSchema = z.object({
  phone,
  password: z.string({ error: 'La contraseña es obligatoria.' }).min(1, 'La contraseña es obligatoria.'),
})

export const changePasswordSchema = z.object({
  currentPassword: z.string({ error: 'Escribe tu contraseña actual.' }).min(1, 'Escribe tu contraseña actual.'),
  newPassword,
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
