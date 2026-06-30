# GemelaAI

Aplicación web profesional para demostrar cómo la Inteligencia Artificial puede apoyar la salud femenina mediante **Gemelos Digitales** de pacientes.

> **Aviso:** Esta aplicación tiene fines académicos y demostrativos. No emite diagnósticos médicos.

## Estructura del proyecto

```
gemela-ai/
├── frontend/     # React + TypeScript + Tailwind CSS
├── backend/      # Node.js + Express + TypeScript (Fase 2)
├── database/     # Esquemas y migraciones Prisma (Fase 2)
└── docs/         # Documentación de arquitectura
```

## Requisitos

- Node.js 20+
- npm 10+
- PostgreSQL 15+ (Fase 2)

## Fase 1 — Ejecutar el frontend

```bash
cd frontend
npm install
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`.

### Credenciales de demo (Fase 1)

| Email              | Contraseña  | Rol        |
|--------------------|-------------|------------|
| ana.torres@gemela.ai | demo1234  | Médico     |
| admin@gemela.ai    | admin1234   | Admin      |

## Scripts disponibles

| Comando         | Descripción              |
|-----------------|--------------------------|
| `npm run dev`   | Servidor de desarrollo   |
| `npm run build` | Build de producción      |
| `npm run preview` | Preview del build      |
| `npm run lint`  | Linter ESLint            |

## Fases de desarrollo

| Fase | Estado     | Contenido                                      |
|------|------------|------------------------------------------------|
| 1    | ✅ Completa | Arquitectura, UI, Login, Dashboard             |
| 2    | Pendiente  | Backend, API REST, PostgreSQL                  |
| 3    | Pendiente  | Pacientes, Historial, Gemela Digital           |
| 4    | Pendiente  | IA, Reportes, Seguridad completa               |

## Documentación

Ver [docs/architecture.md](./docs/architecture.md) para decisiones de diseño y patrones aplicados.
