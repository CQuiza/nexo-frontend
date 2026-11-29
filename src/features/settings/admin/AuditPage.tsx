import { useState } from 'react'
import { Download, ScrollText, Search } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { downloadAuditCsv, useAuditEvents } from './api'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'

export function AuditPage() {
  const auth = useAuth()
  const [actor, setActor] = useState('')
  const [action, setAction] = useState('')
  const [entityType, setEntityType] = useState('')
  const [requestId, setRequestId] = useState('')
  const [filters, setFilters] = useState({ actor: '', action: '', entityType: '', requestId: '' })
  const events = useAuditEvents(filters)
  const [selected, setSelected] = useState<number | null>(null)

  function apply() {
    setFilters({ actor, action, entityType, requestId })
    setSelected(null)
  }

  async function exportCsv() {
    await downloadAuditCsv(auth.request, filters)
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">Ajustes</p>
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-ink-900">
            <ScrollText className="h-5 w-5 text-gold" aria-hidden />
            Auditoría
          </h2>
          <p className="mt-1 text-sm text-navy-500">Evidencia de acciones críticas y cambios de datos.</p>
        </div>
        <Button variant="secondary" onClick={() => void exportCsv()}>
          <Download className="h-4 w-4" aria-hidden />CSV
        </Button>
      </header>

      <form className="grid gap-3 rounded-xl bg-white p-4 shadow-card md:grid-cols-5" onSubmit={(e) => { e.preventDefault(); apply() }}>
        <Input label="Actor" value={actor} onChange={(e) => setActor(e.target.value)} placeholder="correo" />
        <Input label="Acción" value={action} onChange={(e) => setAction(e.target.value)} placeholder="governance." />
        <Input label="Entidad" value={entityType} onChange={(e) => setEntityType(e.target.value)} placeholder="dataset" />
        <Input label="Request ID" value={requestId} onChange={(e) => setRequestId(e.target.value)} />
        <div className="flex items-end"><Button type="submit" className="w-full" variant="secondary"><Search className="h-4 w-4" aria-hidden />Filtrar</Button></div>
      </form>

      {events.isLoading ? <p className="text-sm text-navy-500">Cargando eventos…</p> : null}
      {events.isError ? <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">No se pudo cargar la auditoría.</p> : null}

      <section className="overflow-hidden rounded-xl bg-white shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-navy-50 text-[11px] uppercase text-navy-400"><tr><th className="px-5 py-2">Fecha</th><th className="px-3 py-2">Actor</th><th className="px-3 py-2">Acción</th><th className="px-3 py-2">Entidad</th><th className="px-5 py-2">Request</th></tr></thead>
          <tbody>
            {(events.data?.items ?? []).map((event) => (
              <tr key={event.id} onClick={() => setSelected(selected === event.id ? null : event.id)} className="cursor-pointer border-b border-navy-50 last:border-0 hover:bg-navy-50">
                <td className="px-5 py-2 text-xs text-navy-500">{new Date(event.created_at).toLocaleString('es-MX')}</td>
                <td className="px-3 py-2 text-xs">{event.actor_label || event.actor_type}</td>
                <td className="px-3 py-2 font-mono text-xs text-navy-700">{event.action}</td>
                <td className="px-3 py-2 text-xs">{event.entity_type}{event.entity_id ? ` · ${event.entity_id.slice(0, 8)}` : ''}</td>
                <td className="px-5 py-2 font-mono text-[10px] text-navy-400">{event.request_id?.slice(0, 8) ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {selected ? (
          <pre className="max-h-72 overflow-auto border-t border-navy-100 bg-navy-900 p-4 text-xs text-navy-100">
            {JSON.stringify(events.data?.items.find((item) => item.id === selected), null, 2)}
          </pre>
        ) : null}
      </section>
      <p className="text-xs text-navy-400">{events.data?.total ?? 0} eventos · máximo 100 por vista</p>
    </div>
  )
}
