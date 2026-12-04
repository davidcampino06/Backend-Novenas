import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL es obligatoria'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET debe tener al menos 32 caracteres'),
  JWT_EXPIRES_IN: z.string().default('60d'),
  ADMIN_INVITE_CODE: z.string().min(8, 'ADMIN_INVITE_CODE debe tener al menos 8 caracteres'),
  // Uno o varios orígenes separados por coma, p. ej. "http://localhost:5173,https://novena.vercel.app"
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  NOVENA_TIMEZONE: z.string().default('America/Bogota'),
  DEFAULT_FEE_AMOUNT: z.coerce.number().int().positive().default(40000),
  // Notificaciones push (opcionales): genera las claves con `npx web-push generate-vapid-keys`
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().default('mailto:novena@example.com'),
  // Clave que usa el recordatorio automático (GitHub Actions) para llamar a /api/reminders/run
  REMINDER_SECRET: z.string().min(16, 'REMINDER_SECRET debe tener al menos 16 caracteres').optional(),
  DEFAULT_BINGO_GOAL: z.coerce.number().int().positive().default(600000),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Variables de entorno inválidas o faltantes:')
  for (const issue of parsed.error.issues) console.error(`  - ${issue.path.join('.')}: ${issue.message}`)
  console.error('Revisa tu archivo .env (usa .env.example como guía).')
  process.exit(1)
}

export const env = {
  ...parsed.data,
  allowedOrigins: parsed.data.FRONTEND_URL.split(',').map((origin) => origin.trim().replace(/\/$/, '')).filter(Boolean),
}
