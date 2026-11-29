import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Spinner } from '@/shared/ui/Spinner'
import { useAuth, usePlatformAuth } from './auth-context'

function AuthLoading() {
  return (
    <main className="grid min-h-screen place-items-center bg-canvas-app">
      <Spinner label="Verificando sesión" />
    </main>
  )
}

export function RequireTenantAuth({ children }: { children: ReactNode }) {
  const auth = useAuth()
  const location = useLocation()
  if (auth.isLoading) return <AuthLoading />
  if (!auth.isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <>{children}</>
}

export function RequirePermission({
  permission,
  children,
}: {
  permission: string
  children: ReactNode
}) {
  const auth = useAuth()
  const location = useLocation()
  if (auth.isLoading) return <AuthLoading />
  if (!auth.hasPermission(permission)) {
    return (
      <Navigate
        to="/gestion/acceso-denegado"
        replace
        state={{ from: location.pathname, permission }}
      />
    )
  }
  return <>{children}</>
}

export function RequirePlatformAuth({ children }: { children: ReactNode }) {
  const auth = usePlatformAuth()
  const location = useLocation()
  if (auth.isLoading) return <AuthLoading />
  if (!auth.isAuthenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }
  return <>{children}</>
}
