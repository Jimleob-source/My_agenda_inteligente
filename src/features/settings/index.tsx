import { SlidersHorizontal, UserCircle } from 'lucide-react'
import { ModulePlaceholderPage } from '@/components/shared'

export function ProfileSettingsPage() {
  return (
    <ModulePlaceholderPage
      title="Perfil de usuario"
      description="Información personal, seguridad de cuenta y gestión de sesión en Supabase Auth."
      phaseLabel="Configuración · Perfil"
      icon={UserCircle}
      capabilities={[
        'Actualización de nombre completo, zona horaria y avatar.',
        'Cambio seguro de contraseña y cierre de sesiones activas.',
      ]}
      securityNote="Los permisos nunca dependen de `user_metadata` editable por el cliente; las autorizaciones críticas se validan en base de datos."
    />
  )
}

export function PreferencesSettingsPage() {
  return (
    <ModulePlaceholderPage
      title="Preferencias"
      description="Personalización de moneda, formato de fechas, vista predeterminada de agenda y apariencia."
      phaseLabel="Configuración · Preferencias"
      icon={SlidersHorizontal}
      capabilities={[
        'Moneda principal para reportes financieros y presupuestos.',
        'Preferencias de recordatorios por defecto y tema visual (claro / oscuro / sistema).',
      ]}
      securityNote="Preferencias individuales vinculadas exclusivamente al perfil del usuario autenticado."
    />
  )
}
