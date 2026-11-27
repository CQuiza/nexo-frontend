import { useParams } from 'react-router-dom'
import { BarChart3 } from 'lucide-react'
import { usePublicDashboard } from './api'
import { DashboardGrid } from './DashboardGrid'
import { useSeo } from '@/features/public/seo'

export function PublicDashboardPage() {
  const { slug } = useParams<{ slug: string }>()
  const dashboard = usePublicDashboard(slug)
  useSeo({
    title: dashboard.data ? `${dashboard.data.dashboard.title} · Tablero público` : 'Tablero público',
    description:
      dashboard.data?.dashboard.description || 'Tablero de indicadores con datos abiertos.',
    canonical: slug ? `${window.location.origin}/tableros/${slug}` : undefined,
  })

  if (dashboard.isLoading) {
    return <div className="mx-auto max-w-7xl px-5 py-10 text-sm text-navy-500">Cargando tablero…</div>
  }
  if (dashboard.error || !dashboard.data) {
    return (
      <div className="mx-auto max-w-lg px-5 py-16 text-center">
        <BarChart3 className="mx-auto h-10 w-10 text-navy-300" aria-hidden />
        <h1 className="mt-3 text-2xl font-bold text-navy-900">Tablero no encontrado</h1>
        <p className="mt-2 text-sm text-navy-500">
          {dashboard.error instanceof Error
            ? dashboard.error.message
            : 'El tablero no está publicado o no es público.'}
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-5 py-10">
      <header>
        <p className="text-xs uppercase tracking-widest text-navy-400">Indicadores públicos</p>
        <h1 className="text-3xl font-bold text-navy-900">{dashboard.data.dashboard.title}</h1>
        <p className="mt-2 max-w-3xl text-sm text-navy-500">
          {dashboard.data.dashboard.description || 'Tablero de indicadores de NEXO.'}
        </p>
        <p className="mt-2 text-xs text-navy-400">
          Actualizado {new Date(dashboard.data.dashboard.updated_at).toLocaleDateString('es-MX')} ·
          filtros: {dashboard.data.filters.length ? dashboard.data.filters.join(', ') : 'ninguno'}
        </p>
      </header>
      <DashboardGrid data={dashboard.data} />
      <p className="text-xs text-navy-400">
        Datos publicados mediante gobernanza · NEXO
      </p>
    </div>
  )
}
