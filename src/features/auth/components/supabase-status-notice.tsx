import { Database, Eye } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/app/providers'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/lib/constants'

export function SupabaseStatusNotice() {
  const { isSupabaseReady, enterPreviewMode } = useAuth()
  const navigate = useNavigate()

  if (isSupabaseReady) return null

  const handlePreview = () => {
    enterPreviewMode()
    navigate(ROUTES.DASHBOARD)
  }

  return (
    <div className="space-y-3 rounded-lg border border-amber-500/35 bg-amber-500/5 p-3.5 text-xs">
      <div className="flex items-start gap-2.5">
        <Database
          className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <p className="font-medium text-foreground">Conexión a Supabase pendiente de configurar</p>
          <p className="leading-relaxed text-muted-foreground">
            Configura <code className="font-mono">VITE_SUPABASE_URL</code> y{' '}
            <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> en{' '}
            <code className="font-mono">.env.local</code> cuando confirmes el{' '}
            <code className="font-mono">project_ref</code> de{' '}
            <code className="font-mono">agenda</code>.
          </p>
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full text-xs"
        onClick={handlePreview}
      >
        <Eye className="mr-1.5 size-3.5" aria-hidden="true" />
        Explorar interfaz en modo vista previa (Demo)
      </Button>
    </div>
  )
}
