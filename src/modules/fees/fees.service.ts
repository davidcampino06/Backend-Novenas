import { and, eq } from 'drizzle-orm'
import { env } from '../../config/env.js'
import { db } from '../../db/index.js'
import { feePayments, feeSettings, users } from '../../db/schema.js'
import { notFound } from '../../utils/http-error.js'

export async function getFees(year: number) {
  const setting = await db.query.feeSettings.findFirst({ where: eq(feeSettings.year, year) })
  const payments = await db.select({ userId: feePayments.userId }).from(feePayments).where(eq(feePayments.year, year))
  return { year, amount: setting?.amount ?? env.DEFAULT_FEE_AMOUNT, paidUserIds: payments.map((payment) => payment.userId) }
}

export async function setAmount(year: number, amount: number) {
  await db
    .insert(feeSettings)
    .values({ year, amount })
    .onConflictDoUpdate({ target: feeSettings.year, set: { amount, updatedAt: new Date() } })
  return getFees(year)
}

export async function setPayment(year: number, userId: string, paid: boolean, recordedById: string) {
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) })
  if (!user) throw notFound('Integrante no encontrado.')

  if (paid) {
    await db.insert(feePayments).values({ year, userId, recordedById }).onConflictDoNothing()
  } else {
    await db.delete(feePayments).where(and(eq(feePayments.year, year), eq(feePayments.userId, userId)))
  }
  return getFees(year)
}
