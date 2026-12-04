/** Deja solo los dígitos de un teléfono. */
export function normalizePhone(phone: unknown): string {
  return String(phone ?? '').replace(/\D/g, '')
}

/** Muestra solo los últimos 4 dígitos, para logs. */
export function maskPhone(phone: string): string {
  return phone.length > 4 ? `${'•'.repeat(phone.length - 4)}${phone.slice(-4)}` : '••••'
}
