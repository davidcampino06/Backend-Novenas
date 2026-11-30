import { env } from '../config/env.js'

export const NOVENA_DAYS = 9
export const FIRST_DAY_OF_DECEMBER = 16

/** Fecha de hoy (YYYY-MM-DD) en la zona horaria de la novena, no en UTC. */
export function todayInNovenaTimezone(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: env.NOVENA_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

/** Año de la temporada actual de la novena. */
export function currentNovenaYear(now = new Date()): number {
  return Number(todayInNovenaTimezone(now).slice(0, 4))
}

/** Fecha (YYYY-MM-DD) de un día de la novena: día 1 = 16 de diciembre … día 9 = 24 de diciembre. */
export function novenaDate(year: number, day: number): string {
  return `${year}-12-${String(FIRST_DAY_OF_DECEMBER - 1 + day).padStart(2, '0')}`
}

export function isValidNovenaDay(day: number): boolean {
  return Number.isInteger(day) && day >= 1 && day <= NOVENA_DAYS
}
