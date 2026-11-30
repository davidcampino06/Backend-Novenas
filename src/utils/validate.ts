import type { z } from 'zod'
import { badRequest } from './http-error.js'

/** Valida datos con un esquema de Zod y lanza un 400 con el primer mensaje de error. */
export function validate<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data ?? {})
  if (!result.success) throw badRequest(result.error.issues[0]?.message ?? 'Datos inválidos.')
  return result.data
}
