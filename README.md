# NEURAL_OS — Tracker de Ciencia de Datos e IA

Aplicación web responsiva (PWA) con estética **Sci-Fi HUD / Cyber-Minimalista** para seguir tu hoja de ruta autodidacta en Ciencia de Datos e Inteligencia Artificial. Funciona offline con `localStorage` (`SYNC: LOCAL`) y se sincroniza en la nube con **Supabase** (`SYNC: CLOUD`).

---

## Stack Técnico

- **React 18** + **Vite 6** (navegación por estado, sin `BrowserRouter` para evitar errores 404 en GitHub Pages)
- **Tailwind CSS 3** + estética HUD con esquinas biseladas (`clip-path`), anillo radial y barras segmentadas
- **Lucide React** para iconografía
- **Supabase (`@supabase/supabase-js`)** para autenticación y sincronización con Row Level Security (RLS)
- **PWA** lista para agregar a la pantalla de inicio del celular (`public/manifest.json` + `public/icon.svg`)

---

## 1. Desarrollo Local

```bash
npm install
npm run dev
```

Para generar el build de producción:

```bash
npm run build
npm run preview
```

---

## 2. Conectar Supabase (Sincronización en la Nube)

> **Modo offline automático:** Si todavía no configuras Supabase, la app funciona igual al 100% guardando todo en `localStorage` (`SYNC: LOCAL`).

1. Crea un proyecto gratuito en [supabase.com](https://supabase.com/dashboard).
2. Ve a **SQL Editor → New Query**, copia y pega el contenido completo de [`supabase_setup.sql`](./supabase_setup.sql) y presiona **Run**.
   - Esto crea la tabla `public.user_progress` vinculada a `auth.users` con columnas `jsonb` (`completed_items`, `notes`, `custom_resources`, `sessions`, `streak_data`), una migración segura (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS`) si la tabla ya existía, el trigger de `updated_at` y las políticas de **Row Level Security (RLS)**.
3. Ve a **Project Settings → API** y copia:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon public key** (`VITE_SUPABASE_ANON_KEY`)
4. Para probar localmente, copia `.env.example` a `.env` y completa ambos valores:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-public-key
```

5. *(Opcional)* En **Authentication → Providers → Email**, puedes desactivar *Confirm email* durante pruebas personales si quieres entrar inmediatamente al registrarte.

---

## 3. Publicar en GitHub Pages

El repositorio incluye el workflow automático [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) y `base: './'` en `vite.config.js`.

1. Sube este proyecto a un repositorio en GitHub en la rama `main`.
2. Ve a **Settings → Secrets and variables → Actions → New repository secret** y agrega:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Ve a **Settings → Pages → Build and deployment → Source** y selecciona **GitHub Actions**.
4. Cada `push` a `main` compilará y publicará la app automáticamente (también puedes lanzarlo manualmente desde la pestaña **Actions → Deploy to GitHub Pages → Run workflow**).

---

## 4. Funcionalidades Incluidas

- **Dashboard de Telemetría:** Anillo radial global, resumen por Bloque con barras segmentadas, racha de estudio (streak) de 7 días y botón **Continuar donde dejé**.
- **Mapa de Ruta Interactivo:** 3 Bloques, 8 Módulos desplegables, 35 subtemas y 8 Criterios de Pase (*Boss Check*) que otorgan el badge `100% DOMINADO`, sección colapsable **`MATERIAL DE ESTUDIO // INTEL`** con 26 recursos curados + links propios (agregar/eliminar) y notas personales por módulo.
- **Timer Pomodoro:** Presets `25m / 45m / 60m / 5m / 15m`, registro rápido manual, sonido opcional al finalizar y gráfico ecualizador de minutos estudiados en los últimos 7 días.
- **Sync / Ajustes:** Login/Registro/Logout HUD con Supabase, sincronización automática e inteligente por `updated_at`, respaldo manual Exportar/Importar JSON y reinicio con doble confirmación.
