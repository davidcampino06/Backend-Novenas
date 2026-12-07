/**
 * Deja solo los dígitos de un teléfono y quita el indicativo de Colombia.
 * Así "+57 322 604 2910", "57 3226042910" y "322-604-2910" son el mismo número
 * (el autocompletar del celular suele poner el +57).
 */
export function normalizePhone(phone: unknown): string {
  const digits = String(phone ?? '').replace(/\D/g, '')
  return digits.length === 12 && digits.startsWith('57') ? digits.slice(2) : digits
}

/** Muestra solo los últimos 4 dígitos, para logs. */
export function maskPhone(phone: string): string {
  return phone.length > 4 ? `${'•'.repeat(phone.length - 4)}${phone.slice(-4)}` : '••••'
}
