import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, FileUp, Loader2, UploadCloud, XCircle } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { useCatalog } from '@/features/catalog/api'
import { useCancelJob, useIngestionJobs, type IngestionJob } from './api'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { useToast } from '@/shared/ui/toast-context'

const STATUS_STYLES: Record<string, string> = {
  queued: 'bg-amber-50 text-amber-800',
  running: 'bg-info/10 text-info',
  awaiting_mapping: 'bg-success/10 text-success',
  validated: 'bg-plaza-100 text-plaza-800',
  staged: 'bg-navy-100 text-navy-700',
  failed: 'bg-danger/10 text-danger',
  cancelled: 'bg-navy-100 text-navy-500',
  expired: 'bg-navy-100 text-navy-400',
}

const STATUS_LABELS: Record<string, string> = {
  queued: 'Subida pendiente',
  running: 'Procesando',
  awaiting_mapping: 'Listo para mapeo',
  validated: 'Validado',
  staged: 'En staging',
  failed: 'Falló',
  cancelled: 'Cancelado',
  expired: 'Expirado',
}

function statusIcon(status: string) {
  if (status === 'running') {
    return <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
  }
  if (status === 'staged' || status === 'validated') {
    return <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
  }
  if (status === 'failed' || status === 'expired') {
    return <XCircle className="h-3.5 w-3.5" aria-hidden />
  }
  return <FileUp className="h-3.5 w-3.5" aria-hidden />
}

export function IngestionOverviewPage() {
  const auth = useAuth()
  const catalog = useCatalog({ status: 'active' })
  const jobs = useIngestionJobs()
  const cancelJob = useCancelJob(undefined)
  const { pushToast } = useToast()

  const canWrite = auth.hasPermission('dataset:write')
  const datasetNames = new Map(
    (catalog.data?.items ?? []).map((item) => [item.dataset.id, item.dataset.name]),
  )

  async function cancel(job: IngestionJob) {
    if (!window.confirm(`¿Cancelar la ingesta de «${job.filename}»?`)) return
    try {
      await cancelJob.mutateAsync(job.id)
      pushToast({ title: 'Ingesta cancelada', variant: 'success' })
    } catch (exc) {
      pushToast({
        title: 'No se pudo cancelar',
        description: exc instanceof Error ? exc.message : undefined,
        variant: 'error',
      })
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">Ingesta</p>
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-ink-900">
          <UploadCloud className="h-5 w-5 text-gold" aria-hidden />
          Carga de datos
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-navy-500">
          Selecciona un dataset para cargar y mapear archivos, o revisa las ingestas recientes.
          Nada se publica hasta pasar por gobernanza.
        </p>
      </header>

      <section className="rounded-xl bg-white p-5 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-navy-900">Datasets disponibles</h3>
            <p className="text-sm text-navy-500">
              Solo los datasets con esquema publicado pueden recibir datos.
            </p>
          </div>
          <Link
            to="/gestion/catalogo"
            className="text-sm font-semibold text-ink-900 hover:underline"
          >
            Ver catálogo
          </Link>
        </div>

        {catalog.isLoading ? <p className="text-sm text-navy-500">Cargando datasets…</p> : null}
        {catalog.error ? (
          <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">
            {catalog.error instanceof Error ? catalog.error.message : 'No se pudo cargar.'}
          </p>
        ) : null}
        {!catalog.isLoading && (catalog.data?.items ?? []).length === 0 ? (
          <EmptyState
            title="Sin datasets activos"
            description="Crea un dataset y publica su esquema para poder cargar datos."
          />
        ) : null}

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {(catalog.data?.items ?? []).map((item) => {
            const published = Boolean(item.published_version)
            return (
              <article
                key={item.dataset.id}
                className="flex flex-col rounded-lg border border-navy-100 p-4"
              >
                <p className="text-[11px] uppercase tracking-widest text-navy-400">
                  {item.dataset.slug}
                </p>
                <h4 className="mt-1 text-sm font-bold text-navy-900">{item.dataset.name}</h4>
                <p className="mt-1 line-clamp-2 min-h-10 text-xs text-navy-500">
                  {item.dataset.description || 'Sin descripción.'}
                </p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      published ? 'bg-success/10 text-success' : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {published ? 'esquema publicado' : 'sin publicar'}
                  </span>
                  {canWrite && published ? (
                    <Link
                      to={`/gestion/catalogo/${item.dataset.id}/ingesta`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent-700 hover:underline"
                    >
                      Cargar datos
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </Link>
                  ) : null}
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section className="rounded-xl bg-white p-5 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-navy-900">Ingestas recientes</h3>
            <p className="text-sm text-navy-500">
              Estado de los archivos cargados en este tenant.
            </p>
          </div>
          <span className="text-xs text-navy-400">
            {jobs.isFetching ? 'Actualizando…' : `${jobs.data?.length ?? 0} jobs`}
          </span>
        </div>

        {jobs.isLoading ? <p className="text-sm text-navy-500">Cargando ingestas…</p> : null}
        {jobs.error ? (
          <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">
            {jobs.error instanceof Error ? jobs.error.message : 'No se pudieron cargar.'}
          </p>
        ) : null}
        {!jobs.isLoading && (jobs.data ?? []).length === 0 ? (
          <EmptyState
            title="Sin ingestas"
            description="Cuando cargues un archivo aparecerá aquí con su estado y acciones."
          />
        ) : null}

        <div className="divide-y divide-navy-50">
          {(jobs.data ?? []).map((job) => {
            const canCancel = !['staged', 'cancelled', 'expired'].includes(job.status)
            return (
              <article
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-navy-900">{job.filename}</p>
                  <p className="mt-0.5 text-xs text-navy-400">
                    {datasetNames.get(job.dataset_id) ?? job.dataset_id} ·{' '}
                    {new Date(job.updated_at).toLocaleString('es-MX')}
                  </p>
                  {job.status === 'queued' ? (
                    <p className="mt-1 text-xs text-amber-700">
                      El archivo aún no se ha subido o confirmado.
                    </p>
                  ) : null}
                  {job.status === 'failed' && job.error ? (
                    <p className="mt-1 text-xs text-red-700">{job.error}</p>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      STATUS_STYLES[job.status] ?? 'bg-navy-100 text-navy-600'
                    }`}
                  >
                    {statusIcon(job.status)}
                    {STATUS_LABELS[job.status] ?? job.status}
                  </span>
                  <Link
                    to={`/gestion/catalogo/${job.dataset_id}/ingesta?job=${job.id}`}
                    className="text-xs font-semibold text-accent-700 hover:underline"
                  >
                    Abrir
                  </Link>
                  {canWrite && canCancel ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      loading={cancelJob.isPending}
                      onClick={() => void cancel(job)}
                    >
                      Cancelar
                    </Button>
                  ) : null}
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}
