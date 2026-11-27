import { BarChart3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePublicDashboards } from '@/features/public/api'
import { useSeo } from '@/features/public/seo'

export function PublicDashboardsPage() {
  const dashboards = usePublicDashboards()
  useSeo({
    title: 'Tableros públicos',
    description: 'Indicadores y tableros publicados con datos abiertos.',
  })

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-5 py-10">
      <header>
        <p className="text-xs uppercase tracking-widest text-navy-400">Indicadores</p>
        <h1 className="text-3xl font-bold text-navy-900">Tableros públicos</h1>
        <p className="mt-2 text-sm text-navy-500">
          Visualizaciones agregadas calculadas sobre datasets publicados.
        </p>
      </header>

      {dashboards.isLoading ? <p className="text-sm text-navy-500">Cargando tableros…</p> : null}
      {dashboards.isError ? (
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          No se pudieron cargar los tableros públicos.
        </p>
      ) : null}
      {!dashboards.isLoading && (dashboards.data ?? []).length === 0 ? (
        <div className="rounded-xl bg-white p-10 text-center shadow-card">
          <BarChart3 className="mx-auto h-8 w-8 text-navy-300" aria-hidden />
          <h2 className="mt-3 text-lg font-bold text-navy-900">Aún no hay tableros públicos</h2>
          <p className="mt-1 text-sm text-navy-500">
            Los tableros aparecerán aquí cuando se publiquen.
          </p>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(dashboards.data ?? []).map((dashboard) => (
          <Link
            key={dashboard.id}
            to={`/tableros/${dashboard.slug}`}
            className="rounded-xl bg-white p-5 shadow-card hover:shadow-lg"
          >
            <p className="text-[11px] uppercase tracking-widest text-navy-400">
              v{dashboard.version} · {dashboard.widget_count} widgets
            </p>
            <h2 className="mt-1 text-lg font-bold text-navy-900">{dashboard.title}</h2>
            <p className="mt-2 line-clamp-3 text-sm text-navy-500">
              {dashboard.description || 'Indicadores publicados.'}
            </p>
          </Link>
        ))}
      </div>
    </div>
  )
}
