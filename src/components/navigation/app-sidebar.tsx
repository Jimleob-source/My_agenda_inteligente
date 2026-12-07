import { CalendarCheck2, Lock } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { SIDEBAR_NAVIGATION } from '@/lib/constants'
import { cn } from '@/lib/utils'

export interface AppSidebarProps {
  collapsed?: boolean
  onNavigate?: () => void
  className?: string
}

export function AppSidebar({ collapsed = false, onNavigate, className }: AppSidebarProps) {
  return (
    <aside
      aria-label="Navegación principal"
      className={cn(
        'flex h-full flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200',
        collapsed ? 'w-16' : 'w-64',
        className,
      )}
    >
      {/* Marca */}
      <div
        className={cn(
          'flex h-14 shrink-0 items-center border-b border-sidebar-border px-4',
          collapsed && 'justify-center px-2',
        )}
      >
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            <CalendarCheck2 className="size-4" aria-hidden="true" />
          </div>
          {!collapsed ? (
            <div className="truncate">
              <span className="block truncate text-sm font-semibold tracking-tight">
                Agenda Inteligente
              </span>
              <span className="block truncate text-[11px] text-muted-foreground">
                Productividad y Finanzas
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Secciones de navegación */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        {SIDEBAR_NAVIGATION.map((section) => (
          <div key={section.id} className="space-y-1">
            {!collapsed ? (
              <h2 className="px-2.5 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                {section.title}
              </h2>
            ) : (
              <div className="mx-2 my-1 border-t border-sidebar-border" />
            )}

            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon
                const linkElement = (
                  <NavLink
                    to={item.href}
                    end={item.href === '/'}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors',
                        collapsed && 'justify-center px-2',
                        isActive
                          ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                          : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                      )
                    }
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    {!collapsed ? <span className="truncate">{item.label}</span> : null}
                  </NavLink>
                )

                if (collapsed) {
                  return (
                    <li key={item.id}>
                      <Tooltip>
                        <TooltipTrigger asChild>{linkElement}</TooltipTrigger>
                        <TooltipContent side="right">{item.label}</TooltipContent>
                      </Tooltip>
                    </li>
                  )
                }

                return <li key={item.id}>{linkElement}</li>
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Pie de barra lateral */}
      {!collapsed ? (
        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-2 rounded-md bg-muted/50 px-2.5 py-2 text-[11px] text-muted-foreground">
            <Lock className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="leading-tight">
              Finanzas personales estrictamente privadas y aisladas por RLS.
            </span>
          </div>
        </div>
      ) : null}
    </aside>
  )
}
