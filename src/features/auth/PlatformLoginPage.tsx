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
        <section className="rounded-2xl bg-white p-8 shadow-card">
          <p className="text-xs uppercase tracking-widest text-navy-400">Consola NEXO</p>
          <h1 className="mt-2 text-xl font-bold text-navy-900">Sesión de plataforma activa</h1>
          <p className="mt-2 text-sm text-navy-500">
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
          <div className="space-y-2 text-xs text-navy-500">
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
