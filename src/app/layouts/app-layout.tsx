import { Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AppHeader, AppSidebar } from '@/components/navigation'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { QuickCaptureDialog } from '@/features/quick-capture'
import { ROUTES } from '@/lib/constants'

export function AppLayout() {
  const location = useLocation()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setQuickCaptureOpen((prev) => !prev)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <div className="flex min-h-dvh w-full bg-background">
      <a
        href="#main-content"
        className="sr-only-focusable z-50 rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground focus:fixed focus:top-3 focus:left-3"
      >
        Saltar al contenido principal
      </a>

      {/* Barra lateral en escritorio */}
      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-dvh">
        <AppSidebar collapsed={sidebarCollapsed} />
      </div>

      {/* Menú lateral móvil */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-64 p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Menú de navegación</SheetTitle>
            <SheetDescription>
              Accede a los módulos de organización, finanzas personales y configuración.
            </SheetDescription>
          </SheetHeader>
          <AppSidebar onNavigate={() => setMobileMenuOpen(false)} className="w-full border-r-0" />
        </SheetContent>
      </Sheet>

      {/* Área principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenQuickCapture={() => setQuickCaptureOpen(true)}
        />

        <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-24">
          <Outlet />
        </main>
      </div>

      <QuickCaptureDialog open={quickCaptureOpen} onOpenChange={setQuickCaptureOpen} />

      {location.pathname !== ROUTES.QUICK_CAPTURE ? (
        <Button
          type="button"
          size="icon"
          onClick={() => setQuickCaptureOpen(true)}
          className="fixed right-5 bottom-5 z-30 size-12 rounded-full shadow-lg"
          aria-label="Registro rápido"
          title="Registro rápido (Ctrl+K)"
        >
          <Plus className="size-5" aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  )
}
