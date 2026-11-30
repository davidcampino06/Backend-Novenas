import type { User } from '../db/schema.js'

declare global {
  namespace Express {
    interface Request {
      /** Usuario autenticado; lo asigna el middleware requireAuth. */
      user?: User
    }
  }
}

export {}
