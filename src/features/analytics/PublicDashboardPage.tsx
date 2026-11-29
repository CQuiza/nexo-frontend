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
    return (
      <div className="mx-auto max-w-shell px-5 py-10 text-[13px] text-ink-500">
        Cargando tablero…
      </div>
    )
  }
  if (dashboard.error || !dashboard.data) {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 text-center">
        <BarChart3 className="mx-auto h-8 w-8 text-ink-300" aria-hidden />
        <p className="micro mt-4">Indicadores</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-ink-900">
          Tablero no encontrado
        </h1>
        <p className="mt-2 text-[13px] text-ink-500">
          {dashboard.error instanceof Error
            ? dashboard.error.message
            : 'El tablero no está publicado o no es público.'}
        </p>
      </div>
    )
  }

  return (
    <div className="bg-canvas">
      <div className="mx-auto max-w-shell px-5 pb-14 pt-7 sm:px-8 lg:pb-20">
        <header className="border-b border-ink-900/25 pb-5">
          <p className="micro">Indicadores públicos</p>
          <h1 className="mt-2 font-display text-[clamp(30px,4vw,46px)] font-bold leading-[1.04] tracking-[-0.025em] text-ink-900">
            {dashboard.data.dashboard.title}
          </h1>
          <p className="measure mt-2 text-[13.5px] leading-relaxed text-ink-600">
            {dashboard.data.dashboard.description || 'Tablero de indicadores de NEXO.'}
          </p>
          <p className="mt-3 text-[10.5px] uppercase tracking-[0.12em] text-ink-400">
            Actualizado{' '}
            {new Date(dashboard.data.dashboard.updated_at).toLocaleDateString('es-MX')} · filtros:{' '}
            {dashboard.data.filters.length ? dashboard.data.filters.join(', ') : 'ninguno'}
          </p>
        </header>

        <div className="mt-6">
          <DashboardGrid data={dashboard.data} />
        </div>

        <p className="mt-8 border-t border-ink-900/25 pt-4 text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-500">
          Datos publicados mediante gobernanza · NEXO
        </p>
      </div>
    </div>
  )
}
