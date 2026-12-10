import {
  Bell,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Sun,
  User,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useAuth } from '@/app/providers'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useTheme } from '@/hooks'
import { ROUTES, SIDEBAR_NAVIGATION } from '@/lib/constants'

export interface AppHeaderProps {
  sidebarCollapsed: boolean
  onToggleSidebar: () => void
  onOpenMobileMenu: () => void
  onOpenQuickCapture?: () => void
}

function resolveCurrentTitle(pathname: string): { section: string; label: string } {
  if (pathname === ROUTES.QUICK_CAPTURE) {
    return { section: 'Captura', label: 'Registro rápido' }
  }
  let bestMatch: { section: string; label: string; length: number } | null = null
  for (const section of SIDEBAR_NAVIGATION) {
    for (const item of section.items) {
      if (item.href === '/' && pathname === '/') {
        return { section: section.title, label: item.label }
      }
      if (
        item.href !== '/' &&
        (pathname === item.href || pathname.startsWith(`${item.href}/`)) &&
        (!bestMatch || item.href.length > bestMatch.length)
      ) {
        bestMatch = { section: section.title, label: item.label, length: item.href.length }
      }
    }
  }
  if (bestMatch) {
    return { section: bestMatch.section, label: bestMatch.label }
  }
  return { section: 'Agenda Inteligente', label: 'Panel' }
}

export function AppHeader({
  sidebarCollapsed,
  onToggleSidebar,
  onOpenMobileMenu,
  onOpenQuickCapture,
}: AppHeaderProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, isPreviewMode, signOut } = useAuth()
  const { resolvedTheme, setTheme } = useTheme()

  const { section, label } = resolveCurrentTitle(location.pathname)

  const displayEmail = user?.email ?? (isPreviewMode ? 'Modo vista previa (sin sesión)' : 'Usuario')
  const displayName =
    (typeof user?.user_metadata?.full_name === 'string' && user.user_metadata.full_name) ||
    (isPreviewMode ? 'Vista previa local' : 'Mi cuenta')

  const handleSignOut = async () => {
    try {
      await signOut()
      navigate(ROUTES.AUTH.LOGIN)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo cerrar la sesión.')
    }
  }

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 lg:px-6">
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menú de navegación"
        >
          <Menu className="size-4" aria-hidden="true" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="hidden lg:inline-flex"
          onClick={onToggleSidebar}
          aria-label={sidebarCollapsed ? 'Expandir barra lateral' : 'Contraer barra lateral'}
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="size-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="size-4" aria-hidden="true" />
          )}
        </Button>

        <nav aria-label="Ubicación actual" className="flex items-center gap-1.5 text-sm">
          <span className="hidden text-muted-foreground sm:inline">{section}</span>
          <span className="hidden text-muted-foreground/50 sm:inline" aria-hidden="true">
            /
          </span>
          <span className="font-medium text-foreground">{label}</span>
        </nav>
      </div>

      <div className="flex items-center gap-1.5">
        {onOpenQuickCapture ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onOpenQuickCapture}
            className="gap-1.5 px-2.5 text-xs"
            aria-label="Abrir registro rápido"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Registro rápido</span>
            <kbd className="hidden rounded border border-border bg-background px-1 py-0.5 font-mono text-[10px] text-muted-foreground md:inline-block">
              Ctrl+K
            </kbd>
          </Button>
        ) : null}

        {isPreviewMode ? (
          <Badge
            variant="outline"
            className="hidden border-amber-500/40 bg-amber-500/10 text-amber-700 sm:inline-flex dark:text-amber-300"
          >
            Vista previa (Demo)
          </Badge>
        ) : null}

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          aria-label={resolvedTheme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
        >
          {resolvedTheme === 'dark' ? (
            <Sun className="size-4" aria-hidden="true" />
          ) : (
            <Moon className="size-4" aria-hidden="true" />
          )}
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          asChild
          aria-label="Centro de notificaciones"
        >
          <Link to={ROUTES.SETTINGS.NOTIFICATIONS}>
            <Bell className="size-4" aria-hidden="true" />
          </Link>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="ml-1 gap-2 px-2.5 font-normal"
            >
              <User className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <span className="hidden max-w-36 truncate text-xs sm:inline">{displayName}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-0.5">
                <p className="truncate text-sm font-medium text-foreground">{displayName}</p>
                <p className="truncate text-xs text-muted-foreground">{displayEmail}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to={ROUTES.SETTINGS.PROFILE}>
                <User className="mr-2 size-4" aria-hidden="true" />
                Perfil
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to={ROUTES.SETTINGS.PREFERENCES}>
                <Settings className="mr-2 size-4" aria-hidden="true" />
                Preferencias
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
              <LogOut className="mr-2 size-4" aria-hidden="true" />
              {isPreviewMode ? 'Salir de vista previa' : 'Cerrar sesión'}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
