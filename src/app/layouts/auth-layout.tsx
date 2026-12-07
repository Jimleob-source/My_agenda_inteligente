import { CalendarCheck2, FileScan, ShieldCheck, Wallet } from 'lucide-react'
import { Outlet } from 'react-router-dom'

export function AuthLayout() {
  return (
    <div className="grid min-h-dvh w-full bg-background lg:grid-cols-12">
      {/* Panel lateral informativo (solo escritorio) */}
      <aside className="hidden flex-col justify-between border-r border-border bg-muted/35 p-10 lg:col-span-5 lg:flex">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <CalendarCheck2 className="size-4" aria-hidden="true" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-foreground">
            Agenda Inteligente
          </span>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Tu tiempo, tus organizaciones y tus finanzas en un solo lugar.
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Gestiona asignaciones personales y compartidas, importa cronogramas con inteligencia
              artificial y lleva control estricto de tus compromisos financieros.
            </p>
          </div>

          <ul className="space-y-3 text-sm text-foreground/90">
            <li className="flex items-start gap-2.5">
              <FileScan
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <span>
                Extracción estructurada de PDF e imágenes mediante Gemini con revisión previa.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Wallet className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>
                Presupuestos, tarjetas, créditos y obligaciones recurrentes sin duplicados.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <span>
                Finanzas personales estrictamente privadas y protegidas con Row Level Security.
              </span>
            </li>
          </ul>
        </div>

        <p className="text-xs text-muted-foreground">
          Agenda Inteligente · Plataforma Full Stack sobre Supabase
        </p>
      </aside>

      {/* Contenedor del formulario (ubicado en la mitad superior en móvil para evitar que el teclado oculte el botón) */}
      <main className="flex flex-col justify-start px-4 pt-8 pb-12 sm:px-8 lg:col-span-7 lg:justify-center lg:py-12">
        <div className="mx-auto w-full max-w-sm space-y-6">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <CalendarCheck2 className="size-3.5" aria-hidden="true" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-foreground">
              Agenda Inteligente
            </span>
          </div>

          <Outlet />
        </div>
      </main>
    </div>
  )
}
