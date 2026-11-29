import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthShell } from './AuthShell'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'

async function postJson(path: string, body: unknown) {
  const response = await fetch(path, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = (await response.json()) as Record<string, unknown>
  if (!response.ok) {
    throw new Error(String(data.detail || data.title || 'La operación falló.'))
  }
  return data
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [devToken, setDevToken] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const data = await postJson('/api/v1/auth/password/forgot', { email })
      setSent(true)
      setDevToken(typeof data.dev_token === 'string' ? data.dev_token : null)
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'No se pudo enviar el enlace.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <section className="border border-line bg-surface p-8">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">NEXO</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-ink-900">Recuperar contraseña</h1>
        <p className="mt-2 text-[13px] text-ink-500">
          Introduce tu correo y enviaremos un enlace de recuperación.
        </p>
        {sent ? (
          <div className="mt-5 space-y-3">
            <p className="border border-success/30 bg-success/10 p-3 text-[13px] text-success">
              Si el correo existe, recibirás un enlace. Revisa también el correo no deseado.
            </p>
            {devToken ? (
              <Link
                to={`/recuperar/${devToken}`}
                className="block text-[13px] font-semibold text-ink-900 underline decoration-ink-900/30 underline-offset-4"
              >
                Entorno de desarrollo: abrir enlace de recuperación
              </Link>
            ) : null}
            <Link to="/login" className="block text-[13px] text-ink-600 hover:text-ink-900">
              Volver a inicio de sesión
            </Link>
          </div>
        ) : (
          <form className="mt-5 space-y-4" onSubmit={submit}>
            <Input
              label="Correo"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            {error ? (
              <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">{error}</p>
            ) : null}
            <Button type="submit" className="w-full" loading={loading}>
              Enviar enlace
            </Button>
            <Link to="/login" className="block text-center text-[11px] text-ink-500 hover:text-ink-900">
              Volver a inicio de sesión
            </Link>
          </form>
        )}
      </section>
    </AuthShell>
  )
}
