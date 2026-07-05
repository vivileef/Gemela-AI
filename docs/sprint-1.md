# Sprint 1 — Integración frontend ↔ backend

## Objetivos completados

- [x] Auth real: login, registro y sesión contra `/api/auth/*`
- [x] Cliente API compartido (`frontend/src/lib/api.ts`)
- [x] Proxy de Vite para `/api` en desarrollo
- [x] Hidratación de sesión con `/api/auth/me`
- [x] Página de registro funcional
- [x] Errores visibles en consultas IA (sin fallback silencioso)
- [x] Persistencia inicial sobre Supabase Postgres
- [x] Script `seed:demo` para usuarios de prueba
- [x] Script `npm run dev` en la raíz
- [x] Corrección de bugs en registro y reportes IA

## Bugs corregidos

1. **Registro:** `assignRole` recibía el ID de Supabase en lugar del ID del perfil.
2. **Reportes IA:** los controladores usaban `supabaseUserId` como `userProfileId`.

## Decisiones técnicas

### Proxy en lugar de CORS en dev

El frontend llama a rutas relativas (`/api/...`) y Vite reenvía al backend. En producción se configura `VITE_API_URL`.

### Token en Zustand

Se mantiene `token` como alias de `accessToken` para compatibilidad con servicios existentes. `refreshToken` se persiste para uso futuro.

### Seed de demo

El script crea usuarios en Supabase Auth (confirmados) y perfiles en la base de datos cloud. Requiere `SUPABASE_SERVICE_ROLE_KEY` en `backend/.env` (Project Settings → API en el dashboard).

## Próximo sprint

- Modelo `Patient` en PostgreSQL
- CRUD REST de pacientes
- Dashboard con datos reales
- Refresh token automático
