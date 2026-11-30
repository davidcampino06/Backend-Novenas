import { and, asc, eq } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { bingos } from '../../db/schema.js'
import { notFound } from '../../utils/http-error.js'

const publicColumns = { id: bingos.id, number: bingos.number, date: bingos.date, amount: bingos.amount, notes: bingos.notes }

export async function listBingos(year: number) {
  const rows = await db.select(publicColumns).from(bingos).where(eq(bingos.year, year)).orderBy(asc(bingos.date), asc(bingos.createdAt))
  return { bingos: rows, total: rows.reduce((sum, bingo) => sum + bingo.amount, 0) }
}

export async function createBingo(year: number, data: { number: string; date: string; amount: number; notes: string }, createdById: string) {
  const [bingo] = await db.insert(bingos).values({ ...data, year, createdById }).returning(publicColumns)
  return bingo!
}

export async function deleteBingo(year: number, id: string) {
  const deleted = await db.delete(bingos).where(and(eq(bingos.id, id), eq(bingos.year, year))).returning({ id: bingos.id })
  if (deleted.length === 0) throw notFound('Bingo no encontrado.')
}
