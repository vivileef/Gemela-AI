# GemelaAI

Plataforma web full-stack para seguimiento de salud femenina mediante **gemelas digitales**, expediente clínico, análisis con IA y comunicación entre médico y paciente.

> **Aviso:** proyecto académico y demostrativo. No emite diagnósticos ni reemplaza la atención médica profesional.

---

## Tabla de contenidos

- [Descripción](#descripción)
- [Stack tecnológico](#stack-tecnológico)
- [Arquitectura](#arquitectura)
- [Módulos principales](#módulos-principales)
- [Estructura del repositorio](#estructura-del-repositorio)
- [Requisitos](#requisitos)
- [Instalación y ejecución](#instalación-y-ejecución)
- [Variables de entorno](#variables-de-entorno)
- [Scripts](#scripts)
- [Seguridad](#seguridad)

---

## Descripción

GemelaAI centraliza la información clínica de pacientes en un entorno seguro con roles diferenciados. Los médicos gestionan expedientes, historial y gemelas digitales; los pacientes consultan su salud, registran bienestar y se comunican con su equipo. La capa de IA genera reportes interpretativos, tendencias de bienestar y recomendaciones preventivas (modo simulado o con proveedores reales).

**Roles:** `admin` · `medico` · `paciente`

---

## Stack tecnológico

### Frontend

| Tecnología | Uso |
|------------|-----|
| [React](https://react.dev) 19 | Interfaz SPA y componentes |
| [TypeScript](https://www.typescriptlang.org) | Tipado estático |
| [Vite](https://vite.dev) | Bundler y dev server |
| [Tailwind CSS](https://tailwindcss.com) 4 | Estilos utility-first |
| [React Router](https://reactrouter.com) | Enrutamiento y guards por rol |
| [Zustand](https://zustand.docs.pmnd.rs) | Estado global (auth, settings) |
| [React Hook Form](https://react-hook-form.com) + [Zod](https://zod.dev) | Formularios y validación |
| [Recharts](https://recharts.org) | Gráficas de evolución y bienestar |
| [Lucide](https://lucide.dev) | Iconografía |
| [Vitest](https://vitest.dev) | Tests unitarios |

### Backend

| Tecnología | Uso |
|------------|-----|
| [Node.js](https://nodejs.org) | Runtime |
| [Express](https://expressjs.com) | API REST |
| [TypeScript](https://www.typescriptlang.org) | Tipado y compilación |
| [Zod](https://zod.dev) | Validación de DTOs y requests |
| [Vitest](https://vitest.dev) | Tests de servicios y lógica |
| [PDFKit](https://pdfkit.org) · [ExcelJS](https://github.com/exceljs/exceljs) · [docx](https://github.com/dolanmiu/docx) | Exportación de expedientes y reportes |

### Infraestructura y datos

| Tecnología | Uso |
|------------|-----|
| [Supabase](https://supabase.com) | Auth, PostgreSQL gestionado y API de datos |
| [Supabase JS](https://supabase.com/docs/reference/javascript/introduction) | Cliente en backend (service role / anon) |
| RLS (Row Level Security) | Aislamiento de datos por usuario |

> **No se requiere Docker ni PostgreSQL local.** Toda la base de datos vive en tu proyecto Supabase cloud. El `Dockerfile` incluido es solo para despliegue en producción (Render, etc.).

### Inteligencia artificial

| Proveedor | Uso |
|-----------|-----|
| [OpenAI API](https://platform.openai.com/docs) | Análisis y reportes (`AI_PROVIDER=openai`) |
| [Google Gemini](https://ai.google.dev) | Análisis alternativo (`AI_PROVIDER=gemini`) |
| Modo `mock` | Desarrollo local sin consumo de API |

---

## Arquitectura

Monorepo con **separación por capas** y contrato REST entre cliente y servidor.

```
┌─────────────────────────────────────────────────────────┐
│  Frontend (React)                                       │
│  pages · components · services · stores · hooks         │
└──────────────────────────┬──────────────────────────────┘
                           │ HTTP /api  (JWT Bearer)
┌──────────────────────────▼──────────────────────────────┐
│  Backend (Express)                                      │
│  routes → controllers → services → repositories         │
└──────────────────────────┬──────────────────────────────┘
                           │ Supabase client
┌──────────────────────────▼──────────────────────────────┐
│  Supabase (Auth + PostgreSQL + RLS)                     │
└─────────────────────────────────────────────────────────┘
```

**Principios aplicados**

- Controladores delgados; la lógica de negocio vive en servicios.
- Repositorios encapsulan el acceso a datos vía Supabase (sin conexión directa a Postgres).
- DTOs tipados y validados con Zod en el borde de la API.
- Autenticación con JWT de Supabase; autorización por rol en middleware.
- Vinculación médico–paciente por expediente (`owner` / `linked`) y email de contacto.

---

## Módulos principales

| Módulo | Descripción |
|--------|-------------|
| **Autenticación** | Registro, login, refresh, recuperación y cambio de contraseña |
| **Pacientes** | CRUD clínico, historial, gemela digital y panel de bienestar |
| **Mi salud** | Perfil del paciente, consentimiento, exportación de expediente |
| **Gemelas digitales** | Visualización corporal, zonas críticas, evolución y riesgos |
| **Reportes IA** | Generación, versionado, regeneración y export (PDF / Excel / DOCX) |
| **Calendario** | Citas vinculadas al expediente y eventos manuales |
| **Mensajes** | Conversaciones bidireccionales médico ↔ paciente |
| **Bienestar** | Logs diarios, gráficas temporales e insights en IA/exportación |
| **Configuración** | Idioma (ES/EN), tema, notificaciones y cuenta |
| **Onboarding** | Flujo inicial para pacientes nuevos |

---

## Estructura del repositorio

```
gemela-ai/
├── frontend/
│   └── src/
│       ├── pages/          # Vistas por ruta y rol
│       ├── components/     # UI, gemela digital, wellness, charts
│       ├── services/       # Cliente HTTP hacia /api
│       ├── stores/         # Auth y settings (Zustand)
│       ├── layouts/        # AppLayout, AuthLayout
│       └── routes/         # Guards y rutas protegidas
├── backend/
│   └── src/
│       ├── routes/         # Definición de endpoints
│       ├── controllers/    # Entrada/salida HTTP
│       ├── services/       # Lógica de negocio
│       ├── repositories/   # Acceso a datos
│       ├── middleware/     # Auth, roles, rate limit, validación
│       ├── ai/             # Motor de análisis y proveedores IA
│       └── scripts/        # Seed demo
└── package.json            # Orquestación dev/build/test
```

---

## Requisitos

- [Node.js](https://nodejs.org) 20 o superior
- npm 10+
- Proyecto propio en [Supabase](https://supabase.com) (Auth + Postgres habilitados)
- (Opcional) API key de [OpenAI](https://platform.openai.com) o [Gemini](https://ai.google.dev) para modo `live`

---

## Instalación y ejecución

```bash
# 1. Dependencias
npm install
cd frontend && npm install
cd ../backend && npm install

# 2. Variables de entorno
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# Completa backend/.env con las claves de tu proyecto Supabase

# 3. Verificar configuración y conexión a Supabase
npm run setup:check

# 4. (Opcional) Usuarios demo — solo desarrollo local
npm run seed:demo

# 5. Desarrollo
npm run dev
```

El **esquema de base de datos** se gestiona únicamente en Supabase (Dashboard → SQL Editor). No hay migraciones ni Postgres embebidos en este repositorio.

| Servicio | URL local |
|----------|-----------|
| Frontend | http://localhost:5173 |
| Backend  | http://localhost:4000 |

En desarrollo, [Vite](https://vite.dev) hace proxy de `/api` al backend. Mantén `VITE_API_URL` vacío en `frontend/.env` salvo que despliegues frontend y API por separado.

---

## Variables de entorno

### Backend (`backend/.env`)

| Variable | Descripción |
|----------|-------------|
| `SUPABASE_URL` | URL del proyecto Supabase |
| `SUPABASE_ANON_KEY` | Clave pública (anon) |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave de servicio — **solo servidor** |
| `CORS_ORIGIN` | Origen permitido del frontend |
| `AI_MODE` | `mock` o `live` |
| `AI_PROVIDER` | `openai` o `gemini` |
| `OPENAI_API_KEY` / `GEMINI_API_KEY` | Requeridas en modo `live` |

### Frontend (`frontend/.env`)

| Variable | Descripción |
|----------|-------------|
| `VITE_API_URL` | Base URL del API; vacío en local (usa proxy) |

---

## Scripts

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Frontend + backend en paralelo |
| `npm run dev:frontend` | Solo SPA |
| `npm run dev:backend` | Solo API |
| `npm run build` | Compilación de producción |
| `npm run test` | Tests backend + frontend |
| `npm run setup:check` | Valida `.env` y prueba conexión con Supabase |
| `npm run seed:demo` | Usuarios y datos demo vía Supabase (solo desarrollo) |

---

## Seguridad

- No versiones archivos `.env` ni claves en el repositorio.
- La `SERVICE_ROLE_KEY` y las API keys de IA permanecen exclusivamente en el backend.
- Activa RLS en tablas con datos clínicos y revisa políticas antes de producción.
- Usa HTTPS, CORS acotado al dominio del frontend y contraseñas robustas en producción.
- Restringe o deshabilita `seed:demo` fuera de entornos locales.

---

**GemelaAI** — salud digital con enfoque en prevención, trazabilidad clínica y experiencia por rol.

