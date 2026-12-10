export const ROUTES = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/registro',
    FORGOT_PASSWORD: '/auth/recuperar-clave',
    RESET_PASSWORD: '/auth/actualizar-clave',
  },
  DASHBOARD: '/',
  QUICK_CAPTURE: '/rapido',
  ORGANIZATION: {
    AGENDA: '/agenda',
    ASSIGNMENTS: '/asignaciones',
    DOCUMENTS_AI: '/documentos-ia',
    ORGANIZATIONS: '/organizaciones',
  },
  FINANCE: {
    OVERVIEW: '/finanzas',
    ACCOUNTS: '/finanzas/cuentas',
    BUDGET: '/finanzas/presupuesto',
    TRANSACTIONS: '/finanzas/movimientos',
    DEBTS: '/finanzas/deudas',
    CREDIT_CARDS: '/finanzas/tarjetas',
    OBLIGATIONS: '/finanzas/obligaciones',
    RECURRING: '/finanzas/recurrentes',
    SAVINGS: '/finanzas/ahorros',
    REPORTS: '/finanzas/informes',
  },
  SETTINGS: {
    PROFILE: '/configuracion/perfil',
    GOOGLE_CALENDAR: '/configuracion/google-calendar',
    NOTIFICATIONS: '/configuracion/notificaciones',
    PREFERENCES: '/configuracion/preferencias',
  },
} as const
