import type { NextFunction, Request, Response } from 'express'
import { HttpError } from '../utils/http-error.js'

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ message: 'Ruta no encontrada.' })
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof HttpError) {
    res.status(error.status).json({ message: error.message })
    return
  }
  // JSON mal formado en el body
  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ message: 'El cuerpo de la petición no es un JSON válido.' })
    return
  }
  console.error(error)
  res.status(500).json({ message: 'Ocurrió un error inesperado. Intenta de nuevo.' })
}
