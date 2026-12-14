import { relations } from 'drizzle-orm'
import { boolean, date, index, integer, jsonb, pgEnum, pgTable, primaryKey, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core'

export const AVATAR_BODIES = ['blob', 'bear', 'cat', 'bunny', 'penguin', 'monster', 'panda', 'fox', 'dog', 'owl', 'snowman', 'robot', 'deer', 'gingerbread', 'polar', 'alien', 'unicorn', 'dino', 'koala', 'lion'] as const
export const AVATAR_ACCESSORIES = ['none', 'santa', 'reindeer', 'elf', 'crown', 'scarf', 'glasses', 'headphones', 'beanie', 'bow', 'halo', 'sunglasses', 'mustache', 'earmuffs', 'hero', 'mask', 'cape', 'wrestler', 'astronaut', 'goggles', 'candycane', 'star', 'holly', 'lights', 'gift', 'treehat', 'pirate', 'party', 'cowboy', 'chef'] as const
/** Avatar estilo juego: cuerpo, color, ojos, boca, accesorio y fondo. */
export type Avatar = {
  body: (typeof AVATAR_BODIES)[number]
  color: string
  eyes: number
  mouth: number
  acc: (typeof AVATAR_ACCESSORIES)[number]
  bg: string
}

export const roleEnum = pgEnum('role', ['admin', 'participant'])
export const attendanceStatusEnum = pgEnum('attendance_status', ['attending', 'not_attending', 'pending'])

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 80 }).notNull(),
  phone: varchar('phone', { length: 15 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 100 }).notNull(),
  role: roleEnum('role').notNull().default('participant'),
  active: boolean('active').notNull().default(true),
  /** Avatar personalizado (estilo de DiceBear, semilla, color de fondo y gorro navideño). */
  avatar: jsonb('avatar').$type<Avatar>(),
  ...timestamps,
})

/** Uno de los nueve encuentros de la novena (16 al 24 de diciembre) de un año. */
export const meetings = pgTable(
  'meetings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    year: integer('year').notNull(),
    day: integer('day').notNull(),
    date: date('date', { mode: 'string' }).notNull(),
    time: varchar('time', { length: 5 }).notNull().default('19:00'),
    place: varchar('place', { length: 120 }).notNull().default('Por definir'),
    host: varchar('host', { length: 120 }).notNull().default('Por asignar'),
    notes: varchar('notes', { length: 500 }).notNull().default(''),
    /** Dirección para abrir en Google Maps. */
    address: varchar('address', { length: 200 }).notNull().default(''),
    ...timestamps,
  },
  (table) => [uniqueIndex('meetings_year_day_unique').on(table.year, table.day)],
)

export const attendances = pgTable(
  'attendances',
  {
    meetingId: uuid('meeting_id').notNull().references(() => meetings.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    status: attendanceStatusEnum('status').notNull().default('pending'),
    ...timestamps,
  },
  (table) => [primaryKey({ columns: [table.meetingId, table.userId] })],
)

/** Valor de la cuota de la cena de Nochebuena por año. */
export const feeSettings = pgTable('fee_settings', {
  year: integer('year').primaryKey(),
  amount: integer('amount').notNull(),
  ...timestamps,
})

export const feePayments = pgTable(
  'fee_payments',
  {
    year: integer('year').notNull(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    recordedById: uuid('recorded_by_id').references(() => users.id, { onDelete: 'set null' }),
    paidAt: timestamp('paid_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.year, table.userId] })],
)

/** Meta de ahorro de los bingos por año. */
export const bingoSettings = pgTable('bingo_settings', {
  year: integer('year').primaryKey(),
  goal: integer('goal').notNull(),
  ...timestamps,
})

export const bingos = pgTable(
  'bingos',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    year: integer('year').notNull(),
    number: varchar('number', { length: 40 }).notNull(),
    date: date('date', { mode: 'string' }).notNull(),
    amount: integer('amount').notNull(),
    notes: varchar('notes', { length: 300 }).notNull().default(''),
    createdById: uuid('created_by_id').references(() => users.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (table) => [index('bingos_year_idx').on(table.year)],
)

/** Suscripciones a notificaciones push (una por dispositivo). */
export const pushSubscriptions = pgTable('push_subscriptions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  endpoint: varchar('endpoint', { length: 600 }).notNull().unique(),
  p256dh: varchar('p256dh', { length: 200 }).notNull(),
  auth: varchar('auth', { length: 100 }).notNull(),
  ...timestamps,
})

export const usersRelations = relations(users, ({ many }) => ({
  attendances: many(attendances),
  feePayments: many(feePayments),
}))

export const meetingsRelations = relations(meetings, ({ many }) => ({ attendances: many(attendances) }))

export const attendancesRelations = relations(attendances, ({ one }) => ({
  meeting: one(meetings, { fields: [attendances.meetingId], references: [meetings.id] }),
  user: one(users, { fields: [attendances.userId], references: [users.id] }),
}))

export type User = typeof users.$inferSelect
export type Role = User['role']
export type AttendanceStatus = (typeof attendanceStatusEnum.enumValues)[number]
