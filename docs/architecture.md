# Arquitectura GemelaAI

## Visión general

GemelaAI sigue una **arquitectura por capas** con separación estricta de responsabilidades:

```
Presentación (React)
        ↓
Controladores (Express Routes)
        ↓
Servicios (Business Logic)
        ↓
Repositorios (Data Access)
        ↓
Base de datos (PostgreSQL administrado por Supabase)
```

Cada capa depende únicamente de la inmediatamente inferior.

---

## Fase 1 — Frontend

### Stack

| Tecnología       | Propósito                          |
|------------------|------------------------------------|
| React 19         | UI declarativa                     |
| TypeScript       | Tipado estático                    |
| Tailwind CSS 4   | Estilos utility-first              |
| React Router 7   | Enrutamiento SPA                   |
| Zustand          | Estado global (auth)               |
| React Hook Form  | Formularios                        |
| Zod              | Validación de esquemas             |
| Recharts         | Gráficos del dashboard             |
| Lucide React     | Iconografía                        |

### Estructura de carpetas (frontend)

```
src/
├── components/       # Componentes reutilizables (UI primitivos)
│   ├── ui/           # Button, Input, Card, Badge...
│   └── charts/       # DonutChart, LineChart...
├── layouts/          # AppLayout, AuthLayout
├── pages/            # Vistas por ruta
├── hooks/            # Custom hooks
├── services/         # Capa de comunicación con API
├── stores/           # Estado global (Zustand)
├── types/            # Interfaces y tipos TypeScript
├── data/             # Datos mock (Fase 1)
├── lib/              # Utilidades (cn, formatters)
└── routes/           # Configuración de rutas
```

### Patrones aplicados en Fase 1

| Patrón              | Ubicación                    | Justificación                                      |
|---------------------|------------------------------|----------------------------------------------------|
| **MVC**             | pages / components / stores  | Separar vista, lógica de presentación y estado     |
| **Service Layer**   | `services/auth.service.ts`   | Abstrae la fuente de datos (mock → API en Fase 2) |
| **DTO**             | `types/`                     | Contratos tipados entre capas                      |
| **Dependency Injection** | stores consumen services | Facilita reemplazar mock por API real              |

### Sistema de diseño

- **Paleta:** Morado primario `#7C3AED`, fondos lavanda `#F5F3FF`, sidebar oscuro `#1E1B4B`
- **Tipografía:** Inter (Google Fonts)
- **Border radius:** 12–16px en cards
- **Inspiración:** Apple Health, Notion, Linear

### Autenticación

Autenticación real vía Supabase Auth + JWT. El frontend consume `/api/auth/login`, `/api/auth/register` y `/api/auth/me`. Los tokens se almacenan en Zustand con persistencia en localStorage.

---

## Fase 2 — Backend (en progreso)

```
backend/
├── src/
│   ├── controllers/    # Manejan HTTP request/response
│   ├── services/       # Lógica de negocio
│   ├── repositories/   # Acceso a datos (Supabase)
│   ├── dto/            # Data Transfer Objects
│   ├── middleware/     # Auth, validation, error handler
│   ├── routes/         # Definición de endpoints
│   ├── config/         # Variables de entorno
│   └── ai/             # Módulo IA (Strategy Pattern)
│       ├── strategies/
│       │   ├── openai.strategy.ts
│       │   └── gemini.strategy.ts
│       └── ai.service.ts
└── repositories/
        └── db.types.ts
```

### Patrones planificados (Fases 2–4)

| Patrón              | Uso                                              |
|---------------------|--------------------------------------------------|
| **Repository**      | Abstrae Supabase de la lógica de negocio          |
| **Strategy**        | Intercambiar proveedores IA (OpenAI / Gemini)    |
| **Factory**         | Crear instancias de estrategia IA según config   |
| **DTO**             | Validar y transformar datos entre capas          |

---

## Modelo de datos

```
user_profiles ──< user_roles >── roles
       │
       ├── patients ──< medical_history
       │            ──< patient_wellness_logs
       ├── ai_reports ──< ai_report_versions
       ├── calendar_events
       ├── conversations ──< chat_messages
       └── user_settings
```

Todas las entidades usan **UUID** como llave primaria. El esquema se administra en Supabase (dashboard web), no en el repositorio.

---

## Seguridad

- Autenticación con Supabase Auth (JWT)
- Row Level Security (RLS) en todas las tablas públicas
- Backend usa `service_role` solo en servidor; nunca en el frontend
- Validación de entrada con Zod
- Variables de entorno para secretos
- Rate limiting básico
