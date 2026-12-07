import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { AppHeader, AppSidebar } from '@/components/navigation'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

export function AppLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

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
        />

        <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
