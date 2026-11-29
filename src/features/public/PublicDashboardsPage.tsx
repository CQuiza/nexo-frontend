import { BarChart3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePublicDashboards } from '@/features/public/api'
import { useSeo } from '@/features/public/seo'
import { EmptyState } from '@/shared/ui/EmptyState'

export function PublicDashboardsPage() {
  const dashboards = usePublicDashboards()
  useSeo({
    title: 'Tableros públicos',
    description: 'Indicadores y tableros publicados con datos abiertos.',
  })

  return (
    <div className="bg-canvas">
      <div className="mx-auto max-w-shell px-5 pb-14 pt-7 sm:px-8 lg:pb-20">
        <header className="border-b border-ink-900/25 pb-5">
          <p className="micro">Indicadores</p>
          <h1 className="mt-2 font-display text-[clamp(30px,4vw,46px)] font-bold leading-[1.04] tracking-[-0.025em] text-ink-900">
            Tableros públicos
          </h1>
          <p className="measure mt-2 text-[13.5px] leading-relaxed text-ink-600">
            Visualizaciones agregadas calculadas sobre datasets publicados.
          </p>
        </header>

        {dashboards.isLoading ? (
          <p className="mt-5 text-[13px] text-ink-500">Cargando tableros…</p>
        ) : null}
        {dashboards.isError ? (
          <p className="mt-5 border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">
            No se pudieron cargar los tableros públicos.
          </p>
        ) : null}
        {!dashboards.isLoading && (dashboards.data ?? []).length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title="Aún no hay tableros públicos"
              description="Los tableros aparecerán aquí cuando se publiquen."
            />
          </div>
        ) : null}

        <div className="mt-6 grid gap-px border border-ink-900/15 bg-ink-900/10 md:grid-cols-2 xl:grid-cols-3">
          {(dashboards.data ?? []).map((dashboard) => (
            <Link
              key={dashboard.id}
              to={`/tableros/${dashboard.slug}`}
              className="group flex flex-col bg-surface p-5 transition-colors hover:bg-ink-50"
            >
              <div className="flex items-start justify-between gap-2 border-b border-line-soft pb-2.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-500">
                  v{dashboard.version} · {dashboard.widget_count} widgets
                </p>
                <BarChart3 className="h-4 w-4 text-ink-400" aria-hidden />
              </div>
              <h2 className="mt-3 text-[16px] font-bold leading-snug text-ink-900">
                {dashboard.title}
              </h2>
              <p className="mt-2 line-clamp-3 flex-1 text-[12.5px] leading-relaxed text-ink-500">
                {dashboard.description || 'Indicadores publicados.'}
              </p>
              <span className="mt-4 border-t border-line-soft pt-3 text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-900">
                Abrir tablero
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
