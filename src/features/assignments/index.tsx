import { CheckSquare } from 'lucide-react'
import { ModulePlaceholderPage } from '@/components/shared'

export function AssignmentsPage() {
  return (
    <ModulePlaceholderPage
      title="Asignaciones"
      description="Gestión centralizada de responsabilidades individuales y actividades compartidas con tus organizaciones."
      phaseLabel="Fases 3 y 4 · Asignaciones"
      icon={CheckSquare}
      capabilities={[
        'Listado filtrable por estado, categoría, fecha y organización.',
        'Asignación de responsables y seguimiento de cumplimiento.',
        'Trazabilidad hacia el documento fuente o evento externo en Google Calendar.',
      ]}
      securityNote="El acceso a asignaciones organizacionales valida pertenencia activa y rol (`Owner`, `Admin`, `Editor`, `Member`, `Viewer`) tanto en UI como en RLS."
    />
  )
}
