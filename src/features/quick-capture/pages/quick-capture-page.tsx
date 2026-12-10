import { Zap } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/shared'
import { Card, CardContent } from '@/components/ui/card'
import { QuickCaptureForm, type QuickCaptureTab } from '../components/quick-capture-form'

function parseQuickCaptureTab(raw: string | null): QuickCaptureTab {
  if (raw === 'income' || raw === 'assignment' || raw === 'expense') {
    return raw
  }
  return 'expense'
}

export function QuickCapturePage() {
  const [searchParams] = useSearchParams()
  const initialTab = parseQuickCaptureTab(searchParams.get('tab'))

  return (
    <div className="space-y-6">
      <PageHeader
        title="Registro rápido"
        description="Registra gastos, ingresos o asignaciones en segundos."
      />

      <Card className="mx-auto max-w-lg">
        <CardContent className="pt-6">
          <div className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
            <Zap className="size-3.5 text-primary" />
            <span>Captura optimizada para móvil y atajos rápidos.</span>
          </div>
          <QuickCaptureForm key={initialTab} defaultTab={initialTab} />
        </CardContent>
      </Card>
    </div>
  )
}
