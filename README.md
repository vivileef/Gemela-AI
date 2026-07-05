# GemelaAI

Aplicación web profesional para demostrar cómo la Inteligencia Artificial puede apoyar la salud femenina mediante **Gemelos Digitales** de pacientes.

> **Aviso:** Esta aplicación tiene fines académicos y demostrativos. No emite diagnósticos médicos.

## Estructura del proyecto

```
gemela-ai/
├── frontend/     # React + TypeScript + Tailwind CSS
├── backend/      # Node.js + Express + TypeScript + Supabase Auth
├── docs/         # Documentación de arquitectura
└── package.json
```

## Requisitos

- Node.js 20+
- npm 10+
- Proyecto en [Supabase](https://supabase.com) con Auth y Postgres habilitados

## Inicio rápido

### 1. Instalar dependencias

```bash
npm install
cd frontend && npm install
cd ../backend && npm install
```

### 2. Configurar variables de entorno

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Copia las claves de **Project Settings → API** en [Supabase](https://supabase.com/dashboard/project/idbxexvmiqnugzwbeywl/settings/api) a `backend/.env`:

- `SUPABASE_URL` — ya viene en `.env.example`
- `SUPABASE_ANON_KEY` — clave `anon` / publishable
- `SUPABASE_SERVICE_ROLE_KEY` — clave `service_role` (secreta; solo backend)

### 3. Base de datos en Supabase

El esquema (tablas, RLS, políticas) vive en el [dashboard de Supabase](https://supabase.com/dashboard/project/idbxexvmiqnugzwbeywl). No hay SQL en el repositorio.

Para datos demo (requiere `SUPABASE_SERVICE_ROLE_KEY`):

```bash
npm run db:seed
```

### 4. Ejecutar frontend + backend

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:4000`

En desarrollo, el frontend usa un **proxy de Vite** hacia `/api` — no necesitas configurar CORS manualmente si dejas `VITE_API_URL` vacío.

## Credenciales demo

Tras ejecutar `npm run db:seed`:

| Email                | Contraseña     | Rol       |
|----------------------|----------------|-----------|
| ana.torres@gemela.ai | demo1234       | Médico    |
| maria.garcia@gemela.ai | paciente1234 | Paciente  |
| admin@gemela.ai      | admin1234      | Admin     |

También puedes registrarte en `/register`.

## Scripts disponibles

| Comando              | Descripción                              |
|----------------------|------------------------------------------|
| `npm run dev`        | Frontend + backend en paralelo         |
| `npm run dev:frontend` | Solo frontend                          |
| `npm run dev:backend`  | Solo backend                           |
| `npm run build`      | Build de producción                      |
| `npm run test`       | Tests backend + frontend                 |
| `npm run setup:check` | Verifica que `backend/.env` tenga las claves de Supabase |
| `npm run db:seed`    | Crear usuarios demo en Supabase + DB     |

## Fases de desarrollo

| Fase | Estado        | Contenido                                      |
|------|---------------|------------------------------------------------|
| 1    | ✅ Completa    | Arquitectura, UI, Login, Dashboard             |
| 2    | ✅ Completa    | Backend, Auth real, roles, sesión persistente   |
| 3    | ✅ Completa    | Pacientes persistentes, Gemela Digital, reportes IA unificados |
| 4    | ✅ Completa    | Calendario, mensajes y configuración persistentes en API       |
| 5    | ✅ Completa    | RLS, tests, CI/CD, IA live (OpenAI/Gemini), registro sin admin |

## Documentación

- [Arquitectura](./docs/architecture.md)
- [Fase 1](./docs/phase-1.md)
- [Sprint 1 — Integración](./docs/sprint-1.md)
