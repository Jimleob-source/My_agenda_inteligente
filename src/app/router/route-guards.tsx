import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/app/providers'
import { Skeleton } from '@/components/ui/skeleton'
import { ROUTES } from '@/lib/constants'

function AuthLoadingScreen() {
  return (
    <div
      className="flex min-h-dvh items-center justify-center bg-background p-6"
      role="status"
      aria-label="Verificando sesión"
    >
      <div className="w-full max-w-sm space-y-3">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
    </div>
  )
}

export function ProtectedRoute() {
  const { isAuthenticated, isPreviewMode, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <AuthLoadingScreen />
  }

  if (!isAuthenticated && !isPreviewMode) {
    return <Navigate to={ROUTES.AUTH.LOGIN} state={{ from: location }} replace />
  }

  return <Outlet />
}

export function PublicOnlyRoute() {
  const { isAuthenticated, isPreviewMode, isLoading } = useAuth()

  if (isLoading) {
    return <AuthLoadingScreen />
  }

  if (isAuthenticated || isPreviewMode) {
    return <Navigate to={ROUTES.DASHBOARD} replace />
  }

  return <Outlet />
}
