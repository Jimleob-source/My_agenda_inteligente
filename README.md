# Agenda Inteligente

Plataforma web Full Stack de **organización, productividad colaborativa y finanzas personales**, diseñada con enfoque en seguridad, aislamiento estricto por Row Level Security (RLS), extracción documental estructurada mediante Inteligencia Artificial (Gemini) y una experiencia de usuario sobria, moderna y responsiva.

---

## 1. Descripción del Proyecto

**Agenda Inteligente** integra dos grandes áreas funcionales dentro de una misma plataforma:

1. **Organización y Productividad:**
   - **Agenda Personal:** Calendario interactivo con vistas mensual, semanal y diaria, soporte de recordatorios y estados.
   - **Organizaciones y Equipos:** Espacios colaborativos multiusuario con control granular de roles (`owner`, `admin`, `editor`, `member`, `viewer`).
   - **Importador de Documentos con IA:** Extracción de compromisos, fechas y entregables desde archivos PDF e imágenes mediante **Gemini 1.5 Flash**, con tabla de edición/revisión previa obligatoria antes de confirmar el guardado.
   - **Sincronización con Google Calendar:** Integración OAuth 2.0 y sincronización bidireccional e idempotente de asignaciones.
   - **Centro de Notificaciones:** Despacho de alertas de tareas próximas y vencimientos de facturas sin duplicados.

2. **Finanzas Personales (Estrictamente Privadas):**
   - **Resumen Financiero:** Balance consolidado, ingresos vs. egresos mensuales y ejecución de presupuesto en tiempo real.
   - **Cuentas y Efectivo:** Cuentas bancarias, billeteras digitales y dinero en efectivo con aislamiento RLS.
   - **Presupuestos Mensuales:** Definición de límites globales y asignación por categorías de gasto.
   - **Transacciones:** Registro de ingresos, gastos y transferencias con categorización y prevención de doble contabilidad.
   - **Deudas y Créditos:** Registro de préstamos, cuotas, tasas y plan de amortización con historial de abonos.
   - **Tarjetas de Crédito:** Administración segura (solo últimos 4 dígitos), cupo disponible, fechas de corte/pago y compras diferidas en cuotas automáticas.
   - **Obligaciones y Facturas:** Control de recibos públicos, alquileres y cuentas por pagar con soporte de pagos parciales.
   - **Gastos Recurrentes:** Reglas periódicas con Edge Function idempotente (`occurrence_key`) para autogenerar compromisos.
   - **Metas de Ahorro:** Objetivos con barra de progreso, fecha proyectada y registro de aportes.
   - **Reportes Analíticos:** Gráficos anuales interactivos en Recharts (Evolución de ingresos vs. gastos y distribución por categorías).

> **Aislamiento de Privacidad:** Toda la información financiera está ligada exclusivamente a `user_id = auth.uid()` sin referencias foráneas a organizaciones, asegurando confidencialidad absoluta.

---

## 2. Stack Tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Frontend** | React 19, TypeScript (Strict Mode), Vite 8, React Router v7 |
| **Estilos y UI** | Tailwind CSS v4 (`@tailwindcss/vite`), shadcn/ui, Radix UI, Lucide React |
| **Estado y Formularios** | TanStack Query v5, React Hook Form, Zod, `@hookform/resolvers` |
| **Visualización y Fechas** | Recharts, `date-fns`, `react-day-picker` |
| **Backend y Persistencia** | Supabase (`@supabase/supabase-js` v2.119.0), PostgreSQL 17, Auth, Storage, Edge Functions, RLS |
| **IA e Integraciones** | Google Gemini API (solo en Edge Functions), Google Calendar OAuth 2.0 |
| **Calidad de Código** | ESLint 10, Prettier, TypeScript Strict Mode |

---

## 3. Arquitectura de Carpetas

```text
agenda-inteligente/
├── public/                        # Activos estáticos
├── src/
│   ├── app/
│   │   ├── layouts/               # Layouts autenticados (AppLayout) y públicos (AuthLayout)
│   │   ├── providers/             # AppProviders (Query, Auth, Theme, Tooltip)
│   │   └── router/                # Rutas y guardias (ProtectedRoute, PublicOnlyRoute)
│   ├── components/
│   │   ├── navigation/            # AppSidebar y AppHeader
│   │   ├── shared/                # PageHeader, EmptyState, DemoDataBanner, etc.
│   │   └── ui/                    # 19 componentes base shadcn/ui
│   ├── features/
│   │   ├── auth/                  # Login, Registro, Recuperación de contraseña
│   │   ├── dashboard/             # Panel principal consolidado
│   │   ├── agenda/                # Agenda y calendario personal
│   │   ├── organizations/         # Espacios de trabajo y gestión de miembros
│   │   ├── documents-ai/          # Extractor documental inteligente (Gemini)
│   │   ├── google-calendar/       # Conexión y sincronización OAuth 2.0
│   │   ├── notifications/         # Centro unificado de alertas y recordatorios
│   │   ├── finance/               # Suite financiera completa
│   │   │   ├── overview/          # Resumen financiero consolidado
│   │   │   ├── accounts/          # Cuentas bancarias y efectivo
│   │   │   ├── budget/            # Presupuestos mensuales y por categoría
│   │   │   ├── transactions/      # Ingresos y gastos
│   │   │   ├── debts/             # Deudas, préstamos y amortización
│   │   │   ├── credit-cards/      # Tarjetas y compras diferidas
│   │   │   ├── obligations/       # Facturas y recibos pendientes
│   │   │   ├── recurring/         # Gastos recurrentes periódicos
│   │   │   ├── savings/           # Metas de ahorro y aportes
│   │   │   └── reports/           # Gráficos de tendencias y reportes
│   │   └── settings/              # Preferencias y perfil de usuario
│   ├── hooks/                     # Hooks globales (useAuth, useTheme, useMediaQuery)
│   ├── lib/
│   │   ├── supabase/              # Cliente Supabase, tipos generados del schema y helpers
│   │   ├── utils/                 # cn (Tailwind merge), formateadores de moneda y fechas
│   │   └── validations/           # Esquemas Zod para autenticación y formularios
│   └── styles/                    # globals.css con variables CSS y tema Tailwind v4
├── supabase/
│   ├── functions/
│   │   ├── extract-document/      # Edge Function Gemini Flash para análisis de PDFs/imágenes
│   │   ├── google-calendar-oauth/ # Edge Function para intercambio OAuth 2.0
│   │   ├── google-calendar-sync/  # Edge Function para sincronización bidireccional
│   │   ├── generate-recurring/    # Edge Function idempotente para generar obligaciones
│   │   └── send-notifications/    # Edge Function para despacho de alertas programadas
│   └── config.toml                # Configuración de Supabase CLI
```

---

## 4. Requisitos del Sistema

- **Node.js:** Versión 20 o superior (recomendado 24.x).
- **npm:** Versión 10 o superior (recomendado 11.x).
- **Git:** 2.40+.
- **Supabase CLI:** 2.x+.
- **Cuenta de Supabase:** Proyecto con PostgreSQL 17 y RLS habilitado.

---

## 5. Instalación y Configuración

1. **Clonar e instalar dependencias:**
   ```bash
   cd "C:\Proyectos\agenda inteligente"
   npm install
   ```

2. **Variables de entorno:**
   Copia el archivo de ejemplo y configura tus credenciales:
   ```bash
   copy .env.example .env.local
   ```

   Edita `.env.local` con las claves públicas de tu proyecto Supabase:
   ```env
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-anon-key-aqui
   ```

   > **Seguridad:** Los secretos privados de backend (`GEMINI_API_KEY`, `GOOGLE_CLIENT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`) se configuran únicamente en Supabase Secrets para las Edge Functions (`supabase secrets set`). Nunca deben llevar prefijo `VITE_` ni incluirse en el frontend.

3. **Verificación de Tipos y Calidad:**
   ```bash
   # Comprobar TypeScript en modo estricto
   npm run typecheck

   # Ejecutar el linter ESLint
   npm run lint

   # Verificar formato con Prettier
   npm run format:check
   ```

4. **Ejecutar en desarrollo:**
   ```bash
   npm run dev
   ```
   Abre [http://localhost:5173](http://localhost:5173) en tu navegador.

5. **Compilar para producción:**
   ```bash
   npm run build
   ```
   Genera los archivos optimizados en la carpeta `dist/` con code-splitting por ruta.

---

## 6. Despliegue de Edge Functions

Para desplegar las funciones del backend en tu proyecto remoto de Supabase:

```bash
# Iniciar sesión en Supabase CLI
npx supabase login

# Configurar secretos de backend
npx supabase secrets set GEMINI_API_KEY="tu-gemini-key"
npx supabase secrets set GOOGLE_CLIENT_ID="tu-google-client-id"
npx supabase secrets set GOOGLE_CLIENT_SECRET="tu-google-client-secret"
npx supabase secrets set GOOGLE_REDIRECT_URI="https://<project-ref>.supabase.co/functions/v1/google-calendar-oauth"

# Desplegar las funciones
npx supabase functions deploy extract-document
npx supabase functions deploy google-calendar-oauth
npx supabase functions deploy google-calendar-sync
npx supabase functions deploy generate-recurring
npx supabase functions deploy send-notifications
```
