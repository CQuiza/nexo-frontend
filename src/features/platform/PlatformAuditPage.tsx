import { useQuery } from '@tanstack/react-query'
import { ScrollText } from 'lucide-react'
import { usePlatformAuth } from '@/features/auth/auth-context'
import { useState } from 'react'

interface Event {
  id: number
  action: string
  actor_label: string | null
  entity_type: string
  entity_id: string | null
  tenant_id: string | null
  created_at: string
}

export function PlatformAuditPage() {
  const auth = usePlatformAuth()
  const [action, setAction] = useState('')
  const [actor, setActor] = useState('')
  const query = useQuery({
    queryKey: ['platform-audit', action, actor],
    queryFn: async () => {
      const params = new URLSearchParams({ limit: '100' })
      if (action) params.set('action', action)
      if (actor) params.set('actor', actor)
      const response = await fetch(`/api/v1/platform/audit/events?${params.toString()}`, {
        headers: auth.accessToken
          ? { Authorization: `Bearer ${auth.accessToken}` }
          : {},
      })
      if (!response.ok) throw new Error('No se pudo cargar la auditoría global.')
      return (await response.json()) as { items: Event[]; total: number }
    },
  })

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-300">Consola de plataforma</p>
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold">
          <ScrollText className="h-5 w-5" aria-hidden />
          Auditoría global
        </h2>
        <p className="mt-1 text-sm text-navy-300">Acciones críticas de todos los tenants, sin datos personales innecesarios.</p>
      </header>
      <div className="grid gap-3 rounded-xl bg-white p-4 text-navy-900 md:grid-cols-[1fr_1fr_auto]">
        <label className="text-sm">Acción<input className="mt-1 h-9 w-full rounded border border-navy-200 px-2" value={action} onChange={(e) => setAction(e.target.value)} placeholder="tenant." /></label>
        <label className="text-sm">Actor<input className="mt-1 h-9 w-full rounded border border-navy-200 px-2" value={actor} onChange={(e) => setActor(e.target.value)} placeholder="correo" /></label>
      </div>
      <section className="overflow-hidden rounded-xl bg-white text-navy-900 shadow-card">
        {query.isLoading ? <p className="p-5 text-sm text-navy-500">Cargando…</p> : null}
        {query.isError ? <p className="p-5 text-sm text-red-700">No se pudo cargar la auditoría.</p> : null}
        <table className="w-full text-left text-sm">
          <thead className="border-b border-navy-50 text-[11px] uppercase text-navy-400"><tr><th className="px-5 py-2">Fecha</th><th className="px-3 py-2">Tenant</th><th className="px-3 py-2">Actor</th><th className="px-3 py-2">Acción</th><th className="px-5 py-2">Entidad</th></tr></thead>
          <tbody>
            {(query.data?.items ?? []).map((event) => (
              <tr key={event.id} className="border-b border-navy-50 last:border-0">
                <td className="px-5 py-2 text-xs text-navy-500">{new Date(event.created_at).toLocaleString('es-MX')}</td>
                <td className="px-3 py-2 font-mono text-[10px]">{event.tenant_id?.slice(0, 8) ?? '—'}</td>
                <td className="px-3 py-2 text-xs">{event.actor_label ?? 'sistema'}</td>
                <td className="px-3 py-2 font-mono text-xs">{event.action}</td>
                <td className="px-5 py-2 text-xs">{event.entity_type}{event.entity_id ? ` · ${event.entity_id.slice(0, 8)}` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}
