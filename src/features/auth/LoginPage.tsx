import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './auth-context'
import { AuthShell } from './AuthShell'
import { LoginForm } from './LoginForm'
import { useTenant } from '@/features/tenant/useTenant'
import { Button } from '@/shared/ui/Button'

export function LoginPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { data: tenant } = useTenant()
  const from = (location.state as { from?: string } | null)?.from
  const target = from ?? '/gestion/catalogo'

  if (auth.isAuthenticated && auth.recoveryCodes.length === 0) {
    return (
      <AuthShell>
        <section className="border border-line bg-surface p-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">NEXO</p>
          <h1 className="mt-2 font-display text-2xl font-bold text-ink-900">Sesión activa</h1>
          <p className="mt-2 text-[13px] text-ink-500">
            {auth.user?.full_name ?? auth.user?.email} ya tiene una sesión en{' '}
            {tenant?.name ?? 'esta organización'}.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={() => navigate(target)}>Continuar</Button>
            <Button variant="secondary" onClick={() => void auth.logout()}>
              Cerrar sesión
            </Button>
          </div>
        </section>
      </AuthShell>
    )
  }

  return (
    <AuthShell>
      <LoginForm
        session={auth}
        title="Acceso de organización"
        subtitle={
          tenant
            ? `Accede a ${tenant.name} con tu cuenta institucional.`
            : 'Accede con tu cuenta institucional.'
        }
        onSuccess={() => navigate(target, { replace: true })}
        footer={
          <div className="flex flex-wrap justify-between gap-2 text-[11px] text-ink-500">
            <Link to="/recuperar" className="hover:text-ink-900">
              ¿Olvidaste tu contraseña?
            </Link>
          </div>
        }
      />
    </AuthShell>
  )
}
