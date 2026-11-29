import { useNavigate } from 'react-router-dom'
import { usePlatformAuth } from './auth-context'
import { AuthShell } from './AuthShell'
import { LoginForm } from './LoginForm'
import { Button } from '@/shared/ui/Button'

export function PlatformLoginPage() {
  const auth = usePlatformAuth()
  const navigate = useNavigate()

  if (auth.isAuthenticated && auth.recoveryCodes.length === 0) {
    return (
      <AuthShell>
        <section className="border border-line bg-surface p-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">Consola NEXO</p>
          <h1 className="mt-2 font-display text-2xl font-bold text-ink-900">Sesión de plataforma activa</h1>
          <p className="mt-2 text-[13px] text-ink-500">
            {auth.user?.full_name ?? auth.user?.email} puede administrar tenants.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={() => navigate('/admin/tenants')}>Ir a tenants</Button>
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
        title="Consola de plataforma"
        subtitle="Acceso exclusivo para administradores de NEXO."
        onSuccess={() => navigate('/admin/tenants', { replace: true })}
        footer={
          <div className="space-y-2 text-[11px] text-ink-500">
            <p>El acceso de plataforma requiere TOTP obligatorio.</p>
            <p>
              Si perdiste el autenticador, el restablecimiento se realiza por un procedimiento de
              emergencia auditado desde operación. Contacta al responsable de plataforma.
            </p>
          </div>
        }
      />
    </AuthShell>
  )
}
