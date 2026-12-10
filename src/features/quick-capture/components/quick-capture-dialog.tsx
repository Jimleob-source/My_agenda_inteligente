import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { QuickCaptureForm, type QuickCaptureTab } from './quick-capture-form'

export interface QuickCaptureDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultTab?: QuickCaptureTab
}

export function QuickCaptureDialog({
  open,
  onOpenChange,
  defaultTab = 'expense',
}: QuickCaptureDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Registro rápido</DialogTitle>
          <DialogDescription>
            Registra un gasto, ingreso o asignación en segundos desde cualquier módulo.
          </DialogDescription>
        </DialogHeader>
        <QuickCaptureForm key={defaultTab} defaultTab={defaultTab} onSaved={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}
