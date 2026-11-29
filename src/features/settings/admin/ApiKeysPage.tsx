import { useState, type FormEvent } from 'react'
import { KeyRound, Trash2 } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { useApiKeys, useCreateApiKey, useRevokeApiKey } from './api'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { useToast } from '@/shared/ui/toast-context'

const FIELD = 'h-9 rounded-md border border-navy-200 bg-white px-2 text-sm'
const SCOPES = ['catalog:read', 'records:read', 'stats:read']

export function ApiKeysPage() {
  const auth = useAuth()
  const keys = useApiKeys()
  const create = useCreateApiKey()
  const revoke = useRevokeApiKey()
  const { pushToast } = useToast()
  const [name, setName] = useState('')
  const [scopes, setScopes] = useState<string[]>(['records:read'])
  const [rate, setRate] = useState(60)
  const [daily, setDaily] = useState(10000)
  const [monthly, setMonthly] = useState(200000)
  const [token, setToken] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    try {
      const created = await create.mutateAsync({
        name, scopes, rate_limit_per_min: rate, daily_quota: daily, monthly_quota: monthly,
      })
      setToken(created.token ?? null)
      setName('')
      pushToast({ title: 'API key creada', description: 'Guarda el token: no se volverá a mostrar.', variant: 'success' })
    } catch (exc) {
      pushToast({ title: 'No se pudo crear', description: exc instanceof Error ? exc.message : undefined, variant: 'error' })
    }
  }

  if (!auth.hasPermission('tenant:manage')) {
    return <p className="text-sm text-navy-500">Solo un administrador puede gestionar API keys.</p>
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">Ajustes</p>
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-ink-900"><KeyRound className="h-5 w-5 text-gold" aria-hidden />API keys</h2>
        <p className="mt-1 text-sm text-navy-500">Credenciales para consumidores externos con scopes y cuotas.</p>
      </header>

      {token ? (
        <div className="rounded-xl border border-success/30 bg-success/10 p-4 text-sm">
          <p className="font-semibold text-plaza-900">Copia esta clave ahora; no se mostrará de nuevo.</p>
          <code className="mt-2 block break-all rounded bg-white p-3 text-xs text-navy-800">{token}</code>
        </div>
      ) : null}

      <form onSubmit={submit} className="grid gap-3 rounded-xl bg-white p-5 shadow-card md:grid-cols-4">
        <Input label="Nombre" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
        <label className="text-sm text-navy-700">Rate/min<input className={`${FIELD} mt-1 w-full`} type="number" min={1} value={rate} onChange={(e) => setRate(Number(e.target.value))} /></label>
        <label className="text-sm text-navy-700">Cuota diaria<input className={`${FIELD} mt-1 w-full`} type="number" min={1} value={daily} onChange={(e) => setDaily(Number(e.target.value))} /></label>
        <label className="text-sm text-navy-700">Cuota mensual<input className={`${FIELD} mt-1 w-full`} type="number" min={1} value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} /></label>
        <div className="md:col-span-4 flex flex-wrap items-center gap-4 text-sm text-navy-700">
          <span className="font-medium">Scopes:</span>
          {SCOPES.map((scope) => (
            <label key={scope} className="flex items-center gap-1"><input type="checkbox" checked={scopes.includes(scope)} onChange={(e) => setScopes((current) => e.target.checked ? [...current, scope] : current.filter((item) => item !== scope))} />{scope}</label>
          ))}
          <Button type="submit" className="ml-auto" loading={create.isPending} disabled={!scopes.length}>Crear key</Button>
        </div>
      </form>

      <section className="overflow-hidden rounded-xl bg-white shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-navy-50 text-[11px] uppercase text-navy-400"><tr><th className="px-5 py-2">Nombre</th><th className="px-3 py-2">Prefijo</th><th className="px-3 py-2">Uso</th><th className="px-3 py-2">Estado</th><th className="px-5 py-2 text-right">Acción</th></tr></thead>
          <tbody>
            {(keys.data ?? []).map((key) => (
              <tr key={key.id} className="border-b border-navy-50 last:border-0">
                <td className="px-5 py-3"><p className="font-semibold text-navy-800">{key.name}</p><p className="text-[11px] text-navy-400">{key.scopes.join(' · ')}</p></td>
                <td className="px-3 py-3 font-mono text-xs">{key.prefix}</td>
                <td className="px-3 py-3 text-xs text-navy-500">{key.daily_used}/{key.daily_quota} día · {key.monthly_used}/{key.monthly_quota} mes</td>
                <td className="px-3 py-3 text-xs">{key.revoked_at ? 'revocada' : 'activa'}</td>
                <td className="px-5 py-3 text-right">
                  {!key.revoked_at ? <Button size="sm" variant="ghost" onClick={() => void revoke.mutateAsync(key.id)}><Trash2 className="h-4 w-4" aria-hidden />Revocar</Button> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}
