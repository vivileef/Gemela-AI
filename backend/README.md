# Backend — GemelaAI

API REST con Express, TypeScript, Prisma, PostgreSQL y Supabase Auth.

## Requisitos

- PostgreSQL 15+ (ver `docker-compose.yml` en la raíz)
- Proyecto Supabase con Auth habilitado

## Variables de entorno

Copia `.env.example` a `.env` y completa:

| Variable | Descripción |
|----------|-------------|
| `DATABASE_URL` | Conexión PostgreSQL |
| `SUPABASE_URL` | URL del proyecto Supabase |
| `SUPABASE_ANON_KEY` | Clave anónima |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave de servicio (solo backend) |
| `CORS_ORIGIN` | Origen del frontend (default: `http://localhost:5173`) |
| `AI_PROVIDER` | `openai` o `gemini` (análisis simulado por ahora) |

## Scripts

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Servidor con hot reload |
| `npm run build` | Compilar TypeScript |
| `npm run start` | Ejecutar build de producción |
| `npm run seed:demo` | Crear usuarios demo |
| `npm run prisma:migrate` | Migraciones Prisma |
| `npm run prisma:studio` | Prisma Studio |

## Endpoints principales

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/auth/register` | Registro |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Perfil autenticado |
| POST | `/api/ai/analyze` | Análisis IA (médico/admin) |
| GET | `/api/reports` | Listar reportes IA |
| GET | `/api/reports/:id` | Detalle de reporte |

Ver [docs/architecture.md](../docs/architecture.md) para la arquitectura completa.
