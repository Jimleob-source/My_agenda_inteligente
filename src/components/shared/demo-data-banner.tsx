import { AlertTriangle, Database, Eye, EyeOff } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

export interface DemoDataBannerProps {
  isSupabaseReady: boolean
  showDemoData: boolean
  onToggleDemoData: () => void
}

export function DemoDataBanner({
  isSupabaseReady,
  showDemoData,
  onToggleDemoData,
}: DemoDataBannerProps) {
  return (
    <section
      aria-label="Aviso de estado de datos"
      className="flex flex-col gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
          aria-hidden="true"
        />
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-foreground">
              {showDemoData
                ? 'Datos de demostración (No reales)'
                : 'Vista de estados vacíos (Sin datos simulados)'}
            </span>
            <Badge variant="outline" className="border-amber-500/40 text-xs">
              <Database className="mr-1 size-3" aria-hidden="true" />
              {isSupabaseReady ? 'Supabase configurado' : 'Supabase pendiente de vincular'}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {isSupabaseReady
              ? 'El cliente Supabase está activo. Los módulos se conectarán progresivamente a las 25 tablas del proyecto `agenda`.'
              : 'La conexión al proyecto `agenda` en Supabase está pendiente de confirmar (`VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`). Las cifras mostradas son únicamente de referencia visual.'}
          </p>
        </div>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onToggleDemoData}
        className="shrink-0 text-xs"
      >
        {showDemoData ? (
          <>
            <EyeOff className="mr-1.5 size-3.5" aria-hidden="true" />
            Ver estado vacío
          </>
        ) : (
          <>
            <Eye className="mr-1.5 size-3.5" aria-hidden="true" />
            Ver datos demo
          </>
        )}
      </Button>
    </section>
  )
}
