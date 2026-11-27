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
      <section className="rounded-2xl bg-white p-8 shadow-card">
        <p className="text-xs uppercase tracking-widest text-navy-400">NEXO</p>
        <h1 className="mt-2 text-xl font-bold text-navy-900">Recuperar contraseña</h1>
        <p className="mt-2 text-sm text-navy-500">
          Introduce tu correo y enviaremos un enlace de recuperación.
        </p>
        {sent ? (
          <div className="mt-5 space-y-3">
            <p className="rounded-md bg-plaza-50 p-3 text-sm text-plaza-800">
              Si el correo existe, recibirás un enlace. Revisa también el correo no deseado.
            </p>
            {devToken ? (
              <Link
                to={`/recuperar/${devToken}`}
                className="block text-sm font-semibold text-accent-700 underline"
              >
                Entorno de desarrollo: abrir enlace de recuperación
              </Link>
            ) : null}
            <Link to="/login" className="block text-sm text-navy-600 hover:text-navy-900">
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
              <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>
            ) : null}
            <Button type="submit" className="w-full" loading={loading}>
              Enviar enlace
            </Button>
            <Link to="/login" className="block text-center text-xs text-navy-500 hover:text-navy-900">
              Volver a inicio de sesión
            </Link>
          </form>
        )}
      </section>
    </AuthShell>
  )
}
