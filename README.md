# GemelaAI

Aplicación web profesional para demostrar cómo la Inteligencia Artificial puede apoyar la salud femenina mediante **Gemelos Digitales** de pacientes.

> **Aviso:** Esta aplicación tiene fines académicos y demostrativos. No emite diagnósticos médicos.

## Estructura del proyecto

```
gemela-ai/
├── frontend/     # React + TypeScript + Tailwind CSS
├── backend/      # Node.js + Express + TypeScript + Supabase Auth
├── database/     # Esquemas y migraciones Prisma
├── docs/         # Documentación de arquitectura
└── docker-compose.yml
```

## Requisitos

- Node.js 20+
- npm 10+
- Docker (para PostgreSQL local)
- Proyecto en [Supabase](https://supabase.com) (Auth)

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

Completa `backend/.env` con tu `DATABASE_URL` y credenciales de Supabase.

### 3. Levantar PostgreSQL y migrar

```bash
npm run db:up
npm run db:migrate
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
| `npm run db:up`      | Levantar PostgreSQL con Docker           |
| `npm run db:migrate` | Aplicar migraciones Prisma               |
| `npm run db:seed`    | Crear usuarios demo en Supabase + DB     |

## Fases de desarrollo

| Fase | Estado        | Contenido                                      |
|------|---------------|------------------------------------------------|
| 1    | ✅ Completa    | Arquitectura, UI, Login, Dashboard             |
| 2    | 🔄 En progreso | Backend, Auth real, API IA, integración       |
| 3    | Pendiente     | Pacientes persistentes, Gemela Digital       |
| 4    | Pendiente     | IA real (OpenAI/Gemini), tests, hardening      |

## Documentación

- [Arquitectura](./docs/architecture.md)
- [Fase 1](./docs/phase-1.md)
- [Sprint 1 — Integración](./docs/sprint-1.md)
