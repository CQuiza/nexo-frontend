import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BarChart3, ExternalLink, Plus } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { useCreateDashboard, useDashboards } from './api'
import { Button } from '@/shared/ui/Button'
import { useToast } from '@/shared/ui/toast-context'

const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-amber-50 text-amber-700',
  published: 'bg-success/10 text-success',
  archived: 'bg-navy-100 text-navy-500',
}

export function AnalyticsListPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const dashboards = useDashboards()
  const create = useCreateDashboard()
  const { pushToast } = useToast()
  const [open, setOpen] = useState(false)
  const [slug, setSlug] = useState('')
  const [title, setTitle] = useState('')
  const [visibility, setVisibility] = useState<'private' | 'internal' | 'public'>('private')
  const [error, setError] = useState<string | null>(null)
  const canWrite = auth.hasPermission('analytics:write')

  async function submit() {
    setError(null)
    try {
      const dashboard = await create.mutateAsync({ slug, title, visibility })
      pushToast({ title: 'Tablero creado', variant: 'success' })
      setOpen(false)
      setSlug('')
      setTitle('')
      navigate(`/gestion/indicadores/${dashboard.id}`)
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'No se pudo crear el tablero.')
    }
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">Analítica</p>
          <h2 className="font-display text-2xl font-bold text-ink-900">Indicadores y tableros</h2>
          <p className="mt-1 text-sm text-navy-500">
            KPIs, series y tablas construidos desde los metadatos de cada dataset.
          </p>
        </div>
        {canWrite ? (
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            Nuevo tablero
          </Button>
        ) : null}
      </header>

      {dashboards.isLoading ? <p className="text-sm text-navy-500">Cargando tableros…</p> : null}
      {dashboards.isError ? (
        <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">
          {dashboards.error instanceof Error
            ? dashboards.error.message
            : 'No se pudieron cargar los tableros.'}
        </p>
      ) : null}
      {!dashboards.isLoading && (dashboards.data ?? []).length === 0 ? (
        <div className="rounded-xl bg-white p-10 text-center shadow-card">
          <BarChart3 className="mx-auto h-8 w-8 text-navy-300" aria-hidden />
          <h3 className="mt-3 text-lg font-bold text-navy-900">Aún no hay tableros</h3>
          <p className="mt-1 text-sm text-navy-500">
            Crea uno y agrega widgets sobre tus datasets publicados.
          </p>
          {canWrite ? (
            <Button className="mt-4" onClick={() => setOpen(true)}>
              Crear el primero
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(dashboards.data ?? []).map((dashboard) => (
          <article key={dashboard.id} className="rounded-xl bg-white p-5 shadow-card">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-navy-400">
                  {dashboard.visibility} · v{dashboard.version}
                </p>
                <h3 className="mt-1 text-lg font-bold text-navy-900">{dashboard.title}</h3>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  STATUS_STYLES[dashboard.status] ?? 'bg-navy-100'
                }`}
              >
                {dashboard.status}
              </span>
            </div>
            <p className="mt-2 line-clamp-2 min-h-10 text-sm text-navy-500">
              {dashboard.description || 'Sin descripción.'}
            </p>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs text-navy-400">{dashboard.widget_count} widgets</span>
              <div className="flex gap-2">
                {dashboard.status === 'published' && dashboard.visibility === 'public' ? (
                  <a
                    href={`/tableros/${dashboard.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-ink-900 hover:underline"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden />
                    Público
                  </a>
                ) : null}
                <Link
                  to={`/gestion/indicadores/${dashboard.id}`}
                  className="text-sm font-semibold text-accent-700 hover:underline"
                >
                  Abrir
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>

      {open ? (
        <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-navy-900/50 p-4">
          <div className="mt-20 w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-navy-900">Nuevo tablero</h3>
            {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
            <label className="mt-4 block text-sm text-navy-700">
              Título
              <input
                className="mt-1 h-10 w-full rounded-md border border-navy-200 px-3 text-sm"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Tablero de población"
              />
            </label>
            <label className="mt-3 block text-sm text-navy-700">
              Slug
              <input
                className="mt-1 h-10 w-full rounded-md border border-navy-200 px-3 font-mono text-sm"
                value={slug}
                onChange={(event) => setSlug(event.target.value.toLowerCase())}
                placeholder="poblacion"
              />
            </label>
            <label className="mt-3 block text-sm text-navy-700">
              Visibilidad
              <select
                className="mt-1 h-10 w-full rounded-md border border-navy-200 px-3 text-sm"
                value={visibility}
                onChange={(event) =>
                  setVisibility(event.target.value as 'private' | 'internal' | 'public')
                }
              >
                <option value="private">Privado</option>
                <option value="internal">Interno</option>
                <option value="public">Público</option>
              </select>
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button
                disabled={slug.length < 3 || !title.trim()}
                loading={create.isPending}
                onClick={() => void submit()}
              >
                Crear
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
