import { randomBytes } from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'
import { Router } from 'express'

/**
 * "Versión de los datos": cambia cada vez que alguien guarda algo (un día, un pago, un bingo…).
 * La app la consulta cada rato y, si cambió por obra de otra persona, muestra el aviso
 * "Hay cambios nuevos · Actualizar". Formato: `<arranque>-<contador>`.
 */
const bootId = randomBytes(3).toString('hex')
let counter = 0
let lastChange: { by: string | null; what: string; at: string } | null = null

export const currentVersion = () => `${bootId}-${counter}`

/** Escrituras que NO cambian datos que vean los demás. */
const IGNORED = [/^\/api\/auth\/login$/, /^\/api\/auth\/password$/, /^\/api\/push\//, /^\/api\/reminders\//, /^\/api\/backup/]

const LABELS: [RegExp, string][] = [
  [/^\/api\/meetings/, 'los días de novena'],
  [/^\/api\/attendance/, 'las asistencias'],
  [/^\/api\/fees/, 'la cuota familiar'],
  [/^\/api\/bingos/, 'el bingo'],
  [/^\/api\/auth\/register/, 'la familia (nuevo integrante)'],
  [/^\/api\/users/, 'la familia'],
]

function describe(path: string): string {
  return LABELS.find(([pattern]) => pattern.test(path))?.[1] ?? 'la novena'
}

/** Sube el contador cuando una escritura sale bien y pone la versión en cada respuesta. */
export function dataVersion(req: Request, res: Response, next: NextFunction) {
  const path = req.originalUrl.split('?')[0] ?? ''
  const isWrite = req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS' && !IGNORED.some((pattern) => pattern.test(path))
  const writeHead = res.writeHead.bind(res) as (...args: unknown[]) => Response
  res.writeHead = ((...args: unknown[]) => {
    const status = typeof args[0] === 'number' ? args[0] : res.statusCode
    if (isWrite && status < 400) {
      counter += 1
      lastChange = { by: req.user?.name ?? null, what: describe(path), at: new Date().toISOString() }
    }
    res.setHeader('X-Data-Version', currentVersion())
    return writeHead(...args)
  }) as typeof res.writeHead
  next()
}

export const syncRouter = Router()

// Consulta liviana: no toca la base de datos.
syncRouter.get('/', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.json({ version: currentVersion(), lastChange })
})
