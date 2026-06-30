# Fase 1 — Arquitectura, UI, Login y Dashboard

## Objetivos completados

- [x] Estructura del monorepo (`frontend/`, `backend/`, `database/`, `docs/`)
- [x] Configuración React + TypeScript + Tailwind CSS + Vite
- [x] Sistema de diseño (paleta morada, tipografía Inter, componentes UI)
- [x] Layout con sidebar oscuro y header responsive
- [x] Navegación con React Router y rutas protegidas
- [x] Página de Login con validación (React Hook Form + Zod)
- [x] Dashboard con tarjetas KPI, gráficos y tabla de actividad

---

## Decisiones de diseño

### 1. Monorepo por carpetas

Separar `frontend/`, `backend/` y `database/` permite que cada módulo evolucione de forma independiente. En fases posteriores se pueden añadir workspaces npm o Docker Compose sin reestructurar.

### 2. Service Layer desde Fase 1

`AuthService` abstrae la autenticación aunque hoy use datos mock. En Fase 2 solo se modifica este servicio para llamar al API REST; las páginas y el store no cambian.

```typescript
// Fase 1: mock
const user = MOCK_USERS.find(...)

// Fase 2: HTTP
const response = await fetch('/api/auth/login', ...)
```

### 3. Zustand para estado de auth

Ligero, sin boilerplate, con persistencia en localStorage. Alternativa evaluada: Context API — descartada por re-renders innecesarios en árbol grande.

### 4. Componentes UI atómicos

`Button`, `Input`, `Card`, `Badge`, `StatCard` son primitivos reutilizables. Las páginas los componen sin duplicar estilos — principio DRY.

### 5. Rutas protegidas con guards

`ProtectedRoute` y `PublicRoute` centralizan la lógica de redirección. Evita verificar auth en cada página.

### 6. Placeholder pages

Rutas futuras muestran una página "Disponible en Fase N" para que la navegación del sidebar funcione desde el inicio y el usuario entienda el roadmap.

---

## Patrones aplicados

| Patrón | Implementación | Valor |
|--------|----------------|-------|
| MVC | Pages (V) + Stores (C) + Services (M) | Separación clara |
| Service Layer | `auth.service.ts` | Desacopla UI de datos |
| DTO | `types/index.ts` | Contratos tipados |
| Dependency Injection | Store → Service | Testeable, intercambiable |

---

## Paleta de colores

| Token | Hex | Uso |
|-------|-----|-----|
| primary-600 | `#7C3AED` | Botones, acentos |
| sidebar | `#1E1B4B` | Navegación lateral |
| primary-50 | `#F5F3FF` | Fondos activos |
| slate-50 | `#F8FAFC` | Fondo general |

---

## Responsive

| Breakpoint | Comportamiento |
|------------|----------------|
| `< lg` | Sidebar oculto, hamburger menu |
| `≥ lg` | Sidebar fijo visible |
| `sm` | Grid 2 columnas en stats |
| `xl` | Grid 4 columnas en stats |

---

## Próxima fase

**Fase 2:** Backend Express + Prisma + PostgreSQL + API REST de autenticación y usuarios.
