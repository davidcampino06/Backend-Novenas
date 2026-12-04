import { Router } from 'express'
import { db } from '../../db/index.js'
import { attendances, bingoSettings, bingos, feePayments, feeSettings, meetings, users } from '../../db/schema.js'
import { requireAdmin, requireAuth } from '../../middleware/auth.js'

export const BACKUP_VERSION = 1

/**
 * Respaldo completo en JSON (solo administradores). Incluye todo lo necesario para restaurar
 * con `npm run db:restore -- respaldo.json`. Las suscripciones de notificaciones no se incluyen:
 * cada celular se vuelve a registrar solo al abrir la app.
 */
export const backupRouter = Router()

backupRouter.get('/', requireAuth, requireAdmin, async (req, res) => {
  const [usersRows, meetingsRows, attendanceRows, feeSettingsRows, feePaymentsRows, bingoSettingsRows, bingosRows] = await Promise.all([
    db.select().from(users),
    db.select().from(meetings),
    db.select().from(attendances),
    db.select().from(feeSettings),
    db.select().from(feePayments),
    db.select().from(bingoSettings),
    db.select().from(bingos),
  ])
  console.info(`[respaldo] ${req.user!.name} descargó un respaldo (${usersRows.length} integrantes)`)
  res.setHeader('Cache-Control', 'no-store')
  res.json({
    app: 'novena-familiar',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    tables: {
      users: usersRows,
      meetings: meetingsRows,
      attendances: attendanceRows,
      feeSettings: feeSettingsRows,
      feePayments: feePaymentsRows,
      bingoSettings: bingoSettingsRows,
      bingos: bingosRows,
    },
  })
})
