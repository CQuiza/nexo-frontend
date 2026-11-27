import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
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

export function InvitationAcceptPage() {
  const { token } = useParams<{ token: string }>()
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!token) {
      setError('El enlace no contiene un token.')
      return
    }
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.')
      return
    }
    setError(null)
    setLoading(true)
    try {
      await postJson('/api/v1/auth/invitations/accept', {
        token,
        full_name: fullName,
        password,
      })
      setDone(true)
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'No se pudo aceptar la invitación.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <section className="rounded-2xl bg-white p-8 shadow-card">
        <p className="text-xs uppercase tracking-widest text-navy-400">NEXO</p>
        <h1 className="mt-2 text-xl font-bold text-navy-900">Aceptar invitación</h1>
        {done ? (
          <div className="mt-5 space-y-3">
            <p className="rounded-md bg-plaza-50 p-3 text-sm text-plaza-800">
              Invitación aceptada. Ya puedes iniciar sesión.
            </p>
            <Link to="/login" className="block text-sm font-semibold text-accent-700 underline">
              Iniciar sesión
            </Link>
          </div>
        ) : (
          <form className="mt-5 space-y-4" onSubmit={submit}>
            <Input
              label="Nombre completo"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              minLength={2}
              required
            />
            <Input
              label="Contraseña"
              type="password"
              minLength={10}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              hint="Mínimo 10 caracteres."
              required
            />
            <Input
              label="Confirmar contraseña"
              type="password"
              minLength={10}
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              required
            />
            {error ? (
              <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>
            ) : null}
            <Button type="submit" className="w-full" loading={loading}>
              Aceptar invitación
            </Button>
          </form>
        )}
      </section>
    </AuthShell>
  )
}
