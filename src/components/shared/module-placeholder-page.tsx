import type { LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from './empty-state'
import { PageHeader } from './page-header'

export interface ModulePlaceholderPageProps {
  title: string
  description: string
  phaseLabel: string
  icon: LucideIcon
  capabilities: string[]
  securityNote: string
}

export function ModulePlaceholderPage({
  title,
  description,
  phaseLabel,
  icon,
  capabilities,
  securityNote,
}: ModulePlaceholderPageProps) {
  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        badge={
          <Badge variant="secondary" className="font-normal">
            {phaseLabel}
          </Badge>
        }
      />

      <EmptyState
        icon={icon}
        title={`Módulo de ${title.toLowerCase()} preparado`}
        description="La ruta, navegación y arquitectura base de este módulo están configuradas. Su lógica de negocio y persistencia en Supabase se implementarán tras auditar las 25 tablas del proyecto `agenda`."
      />

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-lg border border-border bg-card p-4">
          <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Alcance funcional previsto
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-foreground">
            {capabilities.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span
                  className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-lg border border-border bg-card p-4">
          <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Seguridad y aislamiento RLS
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{securityNote}</p>
        </section>
      </div>
    </div>
  )
}
