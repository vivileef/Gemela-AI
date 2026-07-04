# Backend — GemelaAI

API REST con Express, TypeScript, Supabase Postgres y Supabase Auth.

## Requisitos

- Proyecto Supabase con Auth habilitado
- Proyecto Supabase con Postgres habilitado

## Variables de entorno

Copia `.env.example` a `.env` y completa:

| Variable | Descripción |
|----------|-------------|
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
