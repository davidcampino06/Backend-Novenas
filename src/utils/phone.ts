/** Deja solo los dígitos de un teléfono. */
export function normalizePhone(phone: unknown): string {
  return String(phone ?? '').replace(/\D/g, '')
}
