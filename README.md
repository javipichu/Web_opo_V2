# Radar Público

Agregador inteligente de oportunidades públicas en España (oposiciones, subvenciones, licitaciones) a partir de boletines oficiales. La clave no es scrapear: es **clasificar, limpiar y filtrar** para que el usuario no tenga que leer el BOE.

## Stack

| | |
|---|---|
| Backend | Node.js 20+, Express, SQLite (better-sqlite3), Zod, JWT, bcrypt |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind v4 |
| Tests | `node --test` nativo (54 tests) |
| Pipeline | Scrapers heurísticos sin IA. Adapter de BOE vía JSON+XML oficial |

## Estructura

```
backend/
  migrations/        Migraciones SQL numeradas
  src/
    config/          env + plans
    db/              conexión SQLite (WAL, FK) + runner de migrations
    middleware/      auth, error, rate-limit, quota, requestLogger
    modules/         auth, alerts, items, users, health (cada uno: routes + service + queries)
    pipeline/        scrapers/, transformer/, runner
    cron/            cron interno opcional
    cli/             scrape.js, transform.js
    lib/             logger, jwt, password
  test/              tests unitarios

frontend/
  src/
    app/             rutas (login, register, /, /items/[id], /alerts)
    components/      Header, Filters, ItemCard, AlertCard, AlertForm
    lib/             api client, AuthContext, tipos
```

## Arranque

### Backend

```bash
cd backend
cp .env.example .env
npm install
npm run migrate
npm run dev
```

`GET http://localhost:3001/health` → `{"status":"ok","db":true,...}`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Abre http://localhost:3000

### Cargar datos del BOE

```bash
# En backend/
npm run scrape -- BOE 2024-05-15    # descarga sumario + XMLs del día
npm run transform                    # convierte raw_items → items
```

### Cron automático (opcional)

En `backend/.env`:

```
CRON_ENABLED=true
CRON_SCHEDULE=0 8 * * *
```

El servidor ejecuta `scrape + transform` cada día a las 08:00 (de la fecha actual UTC).

## Variables de entorno (backend)

| Variable | Default | Notas |
|---|---|---|
| `NODE_ENV` | development | En `production`, el servidor exige `JWT_SECRET` no default |
| `PORT` | 3001 | |
| `DATABASE_PATH` | ./data/radar.db | |
| `CORS_ORIGIN` | http://localhost:3000 | |
| `JWT_SECRET` | (default, falla en producción) | Mínimo 32 chars |
| `CRON_ENABLED` | false | |
| `CRON_SCHEDULE` | `0 8 * * *` | |
| `BOE_RATE_LIMIT_MS` | 1000 | Delay entre peticiones al BOE |

## API

### Auth

```
POST /auth/register       { email, password }                 → { token, user }
POST /auth/login          { email, password }                 → { token, user }
POST /auth/logout         (Bearer)                            → { ok: true }
GET  /auth/me             (Bearer)                            → { user }
```

### Items

```
GET  /api/items?type=oposicion&region=Galicia&search=...&limit=20&offset=0
                          (Bearer + cuota si hay filtros)     → { items, has_more, limit, offset }
GET  /api/items/:id       (Bearer)                            → { item }
```

Filtros: `type`, `stage`, `is_actionable`, `region`, `province`, `source`, `search`, `from`, `to`, `limit`, `offset`.

### Alertas

```
GET    /api/alerts        (Bearer)                            → { alerts: [...] }
POST   /api/alerts        { name, filters }                   → { alert }
DELETE /api/alerts/:id    (Bearer)                            → 204
PATCH  /api/alerts/:id/seen (Bearer)                          → { alert }  # resetea contador de nuevos
```

## Modelo de datos

```
sources(id, code, name, active)
raw_items(id, source_id, external_id, raw_content, status, error, created_at, processed_at)
items(id, raw_item_id, type, stage, is_actionable, title, body, summary,
      province, region, level, published_at, content_hash, metadata_json, created_at, updated_at)
users(id, email, password_hash, role, plan, quota_used, quota_reset_at, created_at)
alerts(id, user_id, name, filters_json, active, last_seen_at, created_at)
```

Pipeline desacoplado: `scraper → raw_items → transformer → items`. Re-clasificar = re-correr el transformer sobre `raw_items` existentes, **sin volver a tocar el BOE**.

## Pipeline interno

```
GET sumario BOE (JSON)
  → raw_items (status: summary_only)
  → fetch XML por documento (rate-limited 1 req/s)
  → raw_items (status: pending) o (status: fetch_error)
  → transformer (regex + diccionario provincias)
  → items (con classify type/stage/is_actionable + location)
  → raw_items (status: processed)
```

El transformer es **determinista**: regex sobre título + epígrafe + departamento. Sin IA. La arquitectura está preparada para añadir IA más tarde (tabla `ai_analysis_queue` cuando la necesitemos), pero hoy no se usa.

## Planes y cuotas

| | Free | Premium |
|---|---|---|
| Búsquedas por mes (rolling 30d) | 50 | ilimitadas |
| Alertas activas | 3 | ilimitadas |
| Cuota se gasta solo en búsquedas **con filtros** | sí | sí |

Reset automático perezoso: al consumir, si `quota_reset_at` ya pasó, se resetea.

## Seguridad aplicada

- Bcrypt 10 rounds para passwords
- JWT HS256, 7 días, header `Authorization: Bearer <token>`
- Mismo error genérico en `/auth/login` para password incorrecto / usuario inexistente (no filtra cuentas)
- Mitigation timing attack: `bcrypt.compare` corre incluso en el camino "usuario no existe"
- Helmet: CSP, HSTS, X-Frame, X-Content-Type-Options, sin `x-powered-by`
- Compression gzip
- Rate limit `/auth/*`: 5 req / 15 min por IP
- Rate limit `/api/*`: 120 req / 60 s por IP
- Validación Zod en toda entrada de usuario
- En frontend: 401 → auto-logout + redirect a /login
- En producción: si `JWT_SECRET` es el default, el servidor falla al arrancar

## Tests

```bash
cd backend && npm test      # 54 tests unitarios
```

Tests cubren:
- `transformer/`: classify, location, normalize (21 tests)
- `items/`: validation, filtros, paginación, cuota (17 tests)
- `alerts/`: validation, planes, conteo, idempotencia (16 tests)

## Decisiones que NO entran en este MVP (deliberadas)

| Tema | Por qué |
|---|---|
| FTS5 para búsqueda | LIKE es suficiente hasta ~10k items. Migración 003 cuando duela |
| Refresh tokens / blacklist | Brief excluye Redis/cache distribuido. JWT 7d aceptable |
| Email verification + envío | Sin SMTP configurado. Cuando lo haya, alertas también van por email |
| Tests E2E (Playwright) | 54 tests unitarios + validación manual con Preview |
| CI/CD, Docker | Out of scope MVP |
| ORM (Prisma/Sequelize) | SQL directo con prepared statements. Mejor depurabilidad |
| Microservicios, Kafka, etc. | Brief: simplicidad primero. SQLite + Express un solo proceso |
| Dark mode | Decisión de producto futura |

## Mejoras conocidas (no bloqueantes)

- **Re-clasificación de items sin re-scrapear**: implementado vía `npm run transform` sobre `raw_items` en `pending`. Útil cuando se ajustan heurísticas.
- **`level` (grupo funcionarial: A1/A2/C1...) no se extrae**: añadir parser dedicado en `transformer/` cuando lo demande el producto.
- **Conteo N+1 en `GET /api/alerts`**: con free=3 alertas es trivial. Optimizable con `GROUP BY` si crece.
- **Frontend localStorage para JWT**: vulnerable a XSS. Aceptado MVP. Migración a cookies httpOnly requiere CSRF tokens.

## Roadmap natural post-MVP

1. **Más fuentes** (DOG, DOGV, BOPV...): el adapter de `pipeline/sources/` es reutilizable.
2. **FTS5** sobre `items.title + summary + body`.
3. **SMTP + alertas por email diarias**: reusa `countItems(filters, last_seen_at)` ya implementado.
4. **Stripe / suscripción premium**.
5. **IA opcional** para re-clasificación de casos ambiguos (`items` → `ai_analysis_queue` → `items_ai_analysis`).
6. **Migrar a PostgreSQL**: el schema y queries son portables; solo `datetime('now')` cambia.
