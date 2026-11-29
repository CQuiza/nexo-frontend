import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { GitPullRequest, Search } from 'lucide-react'
import { useCatalog } from '@/features/catalog/api'
import { useChangesets, type Changeset } from './api'
import { DynamicTable, type DynamicColumn } from '@/shared/tables/DynamicTable'

const selectClass =
  'h-10 w-full rounded-md border border-navy-200 bg-white px-3 text-sm text-navy-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-100'

const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-navy-100 text-navy-600',
  submitted: 'bg-amber-50 text-amber-700',
  in_review: 'bg-info/10 text-info',
  approved: 'bg-success/10 text-success',
  applied: 'bg-plaza-100 text-plaza-800',
  rejected: 'bg-danger/10 text-danger',
  stale: 'bg-orange-50 text-orange-700',
  cancelled: 'bg-navy-100 text-navy-400',
  failed: 'bg-red-100 text-red-800',
}

const STATUSES = [
  'draft',
  'submitted',
  'in_review',
  'approved',
  'applied',
  'rejected',
  'stale',
  'cancelled',
]

export function GovernanceListPage() {
  const catalog = useCatalog({ status: 'active' })
  const [params] = useSearchParams()
  const [status, setStatus] = useState('')
  const [datasetId, setDatasetId] = useState(params.get('dataset') ?? '')
  const changesets = useChangesets({ status: status || undefined, datasetId: datasetId || undefined })

  const columns: DynamicColumn<Changeset>[] = [
    {
      key: 'title',
      header: 'Changeset',
      render: (item) => (
        <Link to={`/gestion/gobernanza/${item.id}`} className="block">
          <span className="block text-sm font-semibold text-navy-900 hover:text-accent-700">
            {item.title || 'Sin título'}
          </span>
          <span className="block text-[11px] text-navy-400">
            {item.dataset_name} · v{String(item.base_version_id ?? '').slice(0, 8)}
          </span>
        </Link>
      ),
    },
    {
      key: 'status',
      header: 'Estado',
      render: (item) => (
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[item.status] ?? 'bg-navy-100 text-navy-600'}`}
        >
          {item.status}
        </span>
      ),
    },
    {
      key: 'counts',
      header: 'Filas',
      render: (item) => (
        <span className="text-xs text-navy-600">
          {String(item.counts?.valid ?? 0)} válidas · {String(item.counts?.invalid ?? 0)} con errores
        </span>
      ),
    },
    {
      key: 'updated_at',
      header: 'Actualizado',
      render: (item) => (
        <span className="text-xs text-navy-500">
          {new Date(item.updated_at).toLocaleString('es-MX')}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (item) => (
        <Link
          to={`/gestion/gobernanza/${item.id}`}
          className="text-xs font-semibold text-accent-700 hover:underline"
        >
          Revisar
        </Link>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <header>
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">Gobernanza</p>
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-ink-900">
          <GitPullRequest className="h-5 w-5 text-gold" aria-hidden />
          Changesets
        </h2>
        <p className="mt-1 text-sm text-navy-500">
          Revisa, aprueba y publica cambios de datos. Nada se publica sin aprobación.
        </p>
      </header>

      <section className="rounded-xl bg-white p-5 shadow-card">
        <div className="grid gap-3 md:grid-cols-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-navy-700">Estado</span>
            <select
              className={selectClass}
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="">Todos</option>
              {STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 md:col-span-2">
            <span className="text-sm font-medium text-navy-700">Dataset</span>
            <select
              className={selectClass}
              value={datasetId}
              onChange={(event) => setDatasetId(event.target.value)}
            >
              <option value="">Todos</option>
              {(catalog.data?.items ?? []).map((item) => (
                <option key={item.dataset.id} value={item.dataset.id}>
                  {item.dataset.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <span className="inline-flex items-center gap-1 text-xs text-navy-400">
              <Search className="h-3.5 w-3.5" aria-hidden />
              {changesets.data?.total ?? 0} changesets
            </span>
          </div>
        </div>
      </section>

      <section className="rounded-xl bg-white p-5 shadow-card">
        {changesets.isLoading ? <p className="text-sm text-navy-500">Cargando…</p> : null}
        {changesets.error ? (
          <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">
            {changesets.error instanceof Error ? changesets.error.message : 'Error.'}
          </p>
        ) : null}
        <DynamicTable
          columns={columns}
          rows={changesets.data?.items ?? []}
          rowKey={(item) => item.id}
          empty="No hay changesets para los filtros seleccionados."
        />
      </section>
    </div>
  )
}
