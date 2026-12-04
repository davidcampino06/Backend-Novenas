# Novena Familiar · Backend

API REST de **Novena Familiar**, una app para organizar la novena de aguinaldos en familia: encuentros del 16 al 24 de diciembre, asistencia, cuota de la cena de Nochebuena y ahorro de bingos.

**Stack:** Node.js · Express 5 · TypeScript · PostgreSQL · Drizzle ORM · JWT · Zod

Frontend: [Frontend-Novenas](https://github.com/davidcampino06/Frontend-Novenas)

## Estructura

```
src/
├── config/env.ts          # Valida las variables de entorno al arrancar
├── db/
│   ├── schema.ts          # Tablas de la base de datos
│   ├── index.ts           # Conexión a PostgreSQL
│   └── migrate.ts         # Aplica migraciones
├── middleware/            # Autenticación y manejo de errores
├── modules/               # Un módulo por recurso: rutas → controlador → servicio
│   ├── auth/  users/  meetings/  attendance/  fees/  bingos/
├── utils/                 # Fechas en hora de Colombia, validación, errores HTTP
├── app.ts                 # Configuración de Express
└── server.ts              # Punto de entrada
drizzle/                   # Migraciones SQL generadas
scripts/import-json.ts     # Importa los datos del borrador anterior (JSON)
```

## Modelo de datos

| Tabla | Para qué sirve |
|---|---|
| `users` | Integrantes (teléfono único, contraseña con bcrypt, rol `admin` o `participant`, avatar) |
| `meetings` | Los 9 encuentros de cada año (fecha, hora, lugar, responsable, notas) |
| `attendances` | Respuesta de cada integrante para cada encuentro |
| `fee_settings` / `fee_payments` | Valor de la cuota por año y quién ya pagó |
| `bingos` / `bingo_settings` | Dinero recaudado en cada bingo y meta de ahorro por año |

## Correr en local

Requisitos: Node.js 20.19 o superior y PostgreSQL 14 o superior.

```bash
npm install
cp .env.example .env          # en Windows: copy .env.example .env
# Edita .env: DATABASE_URL, JWT_SECRET y ADMIN_INVITE_CODE

npm run db:migrate            # crea las tablas
npm run dev                   # http://localhost:3001/api/health
```

Para traer los datos del borrador anterior (usuarios, calendario, asistencia, cuotas):

```bash
npm run db:import-json -- "../proyecto personal/data"
```

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor con recarga automática |
| `npm run build` / `npm start` | Compila a `dist/` y lo ejecuta |
| `npm run typecheck` | Revisa tipos sin compilar |
| `npm run db:generate` | Genera una migración nueva tras cambiar `schema.ts` |
| `npm run db:migrate` | Aplica migraciones (local, usa `.env`) |
| `npm run db:migrate:prod` | Aplica migraciones en producción (usa `dist/`) |
| `npm run db:studio` | Explorador visual de la base de datos |

## Endpoints

Todas las rutas empiezan por `/api`. Las marcadas con 🔒 requieren `Authorization: Bearer <token>` y las de 👑, rol de administrador.

| Método | Ruta | |
|---|---|---|
| GET | `/health` | Estado del servidor y la base de datos |
| POST | `/auth/register` | Crear cuenta (`adminCode` opcional, máximo 2 admins) |
| POST | `/auth/login` | Iniciar sesión |
| GET | `/auth/me` | 🔒 Usuario actual |
| GET | `/users` | 🔒 Integrantes (los teléfonos solo los ven los admins) |
| PATCH | `/users/:id` | 👑 Activar/desactivar o cambiar rol |
| DELETE | `/users/:id` | 👑 Eliminar un integrante |
| PUT | `/users/me/avatar` | 🔒 Guardar mi avatar |
| GET | `/meetings` | 🔒 Los 9 encuentros del año |
| PATCH | `/meetings/:day` | 👑 Editar hora, lugar, responsable y notas |
| GET / PATCH | `/attendance/:day/me` | 🔒 Mi asistencia a un día |
| GET | `/attendance/summary` | 🔒 Cuántos confirmaron cada día |
| GET | `/attendance/:day` | 👑 Asistencia de todos para un día |
| GET | `/fees` | 🔒 Valor de la cuota y quién pagó |
| PATCH | `/fees` | 👑 Cambiar el valor de la cuota |
| PUT | `/fees/payments/:userId` | 👑 Marcar o desmarcar un pago |
| GET | `/attendance/medals` | 🔒 Noches asistidas por integrante (medallas) |
| GET | `/push/public-key` | Clave pública para notificaciones |
| POST | `/push/subscribe` · `/push/unsubscribe` | 🔒 Activar/desactivar notificaciones en un dispositivo |
| POST | `/push/test` | 🔒 Notificación de prueba |
| POST | `/push/broadcast` | 👑 Aviso a toda la familia |
| POST | `/reminders/run` | Recordatorio diario (lo llama GitHub Actions con `x-reminder-secret`) |
| GET | `/bingos` | 🔒 Bingos del año, total y meta |
| PUT | `/bingos/goal` | 👑 Cambiar la meta de ahorro |
| POST | `/bingos` | 👑 Registrar bingo |
| DELETE | `/bingos/:id` | 👑 Eliminar bingo |

## Recordatorios automáticos

Las notificaciones push llegan al celular de quienes las activen en la app (en iPhone, con la app instalada en la pantalla de inicio).

1. Genera las claves: `npx web-push generate-vapid-keys`
2. En Render agrega `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:tu-correo`) y `REMINDER_SECRET` (texto aleatorio de 16+ caracteres).
3. En GitHub → *Settings → Secrets and variables → Actions* agrega `API_URL` (URL de Render) y `REMINDER_SECRET` (el mismo).
4. El workflow `.github/workflows/recordatorios.yml` envía el aviso del 15 al 24 de diciembre a las 5:00 p. m. (hora de Colombia). También se puede lanzar a mano desde la pestaña *Actions*.

## Seguridad

- Sin valores secretos por defecto: el servidor no arranca si faltan `JWT_SECRET` o `ADMIN_INVITE_CODE`.
- En cada petición el rol y el estado se leen de la base de datos, así que desactivar una cuenta o quitar un rol aplica de inmediato.
- Contraseñas con bcrypt, límite de intentos en login/registro, CORS restringido al frontend y cabeceras con Helmet.
- Toda entrada se valida con Zod.

## Publicar (gratis)

1. **Base de datos – [Neon](https://neon.tech):** crea un proyecto y copia la *connection string* (termina en `?sslmode=require`).
2. **API – [Render](https://render.com):** *New → Web Service* desde este repositorio.
   - Build command: `npm ci && npm run build`
   - Start command: `npm run db:migrate:prod && npm start`
   - Variables de entorno: `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `ADMIN_INVITE_CODE`, `FRONTEND_URL` (la URL de Vercel).
3. Comprueba `https://<tu-servicio>.onrender.com/api/health`.

> En el plan gratis de Render el servidor se duerme tras un rato sin uso; la primera petición puede tardar unos segundos.

## Autor

David Esteban Campiño Igua · [@davidcampino06](https://github.com/davidcampino06)

## Respaldo y restauración

- Un administrador descarga el respaldo desde **Familia → Descargar respaldo** (archivo JSON con todos los datos; guárdalo en privado).
- Para restaurarlo en una base de datos (nueva o existente), con su `DATABASE_URL` en `.env`:

```bash
npm run db:migrate
npm run db:restore -- "ruta/novena-respaldo-AAAA-MM-DD.json"
```

Solo agrega lo que falta; no borra ni sobrescribe, así que se puede ejecutar varias veces.

## Salud del servicio

`GET /api/health` responde `200` si la API y la base de datos funcionan y hay integrantes registrados, y `503` si la base de datos está vacía (señal de que `DATABASE_URL` apunta a otra base). Úsalo como *Health Check Path* en Render y en el monitor de disponibilidad.
