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
| `AI_PROVIDER` | `openai` o `gemini` |
| `AI_MODE` | `mock` (local) o `live` (llamadas reales) |
| `OPENAI_API_KEY` | Requerida si `AI_MODE=live` y `AI_PROVIDER=openai` |
| `GEMINI_API_KEY` | Requerida si `AI_MODE=live` y `AI_PROVIDER=gemini` |

## Scripts

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Servidor con hot reload |
| `npm run build` | Compilar TypeScript |
| `npm run start` | Ejecutar build de producción |
| `npm run test` | Ejecutar tests unitarios |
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
| GET | `/api/reports/export?format=xlsx` | Exportar todos los reportes (Excel) |
| GET | `/api/reports/:id` | Detalle de reporte |
| GET | `/api/reports/:id/versions` | Historial de versiones |
| GET | `/api/reports/:id/export?format=pdf\|xlsx\|docx` | Exportar reporte |
| DELETE | `/api/reports/:id` | Eliminar reporte (médico/admin) |
| POST | `/api/ai/regenerate` | Regenerar reporte archivando versión anterior |

Ver [docs/architecture.md](../docs/architecture.md) para la arquitectura completa.
