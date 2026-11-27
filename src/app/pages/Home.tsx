import { useState, type FormEvent } from 'react'
import { ArrowRight, BarChart3, Database, MapPinned, Search } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { usePublicPortal } from '@/features/public/api'
import { useSeo } from '@/features/public/seo'

export function Home() {
  const portal = usePublicPortal()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const name = portal.data?.tenant.branding.name ?? 'NEXO'
  const total = portal.data?.dataset_total ?? 0
  const dashboards = portal.data?.dashboard_total ?? 0
  useSeo({
    title: `${name} · Datos abiertos`,
    description:
      portal.data?.tenant.branding.name
        ? `Catálogo, visor y tableros de datos abiertos de ${name}.`
        : 'Portal de datos abiertos de NEXO.',
  })

  function search(event: FormEvent) {
    event.preventDefault()
    navigate(`/catalogo?q=${encodeURIComponent(query)}`)
  }

  return (
    <div>
      <section className="relative overflow-hidden bg-[var(--tenant-primary)] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(31,138,112,0.35),transparent_45%),radial-gradient(circle_at_80%_0%,rgba(47,111,237,0.25),transparent_40%)]" />
        <div className="relative mx-auto flex max-w-7xl flex-col gap-10 px-5 py-20 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <span className="rounded-full border border-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-navy-100">
              Portal de datos abiertos
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-tight sm:text-5xl">
              Datos públicos para entender y transformar el territorio.
            </h1>
            <p className="mt-5 max-w-xl text-base text-navy-100">
              Explora {total > 0 ? `${total} datasets` : 'los datasets'} publicados, consulta
              mapas interactivos y descarga información con licencia y metadatos claros.
            </p>
            <form onSubmit={search} className="mt-8 flex max-w-xl gap-2" role="search">
              <label className="sr-only" htmlFor="public-search">
                Buscar datasets
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400"
                  aria-hidden
                />
                <input
                  id="public-search"
                  className="h-11 w-full rounded-md border-0 bg-white pl-10 pr-3 text-sm text-navy-900 shadow-sm focus:ring-2 focus:ring-[var(--tenant-accent)]"
                  placeholder="Busca por nombre, tema o palabra clave…"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-11 items-center gap-2 rounded-md bg-[var(--tenant-accent)] px-4 text-sm font-semibold text-white hover:opacity-90"
              >
                Buscar
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </form>
            <div className="mt-5 flex flex-wrap gap-2 text-xs text-navy-200">
              {(portal.data?.categories ?? []).slice(0, 5).map((category) => (
                <Link
                  key={category.id}
                  to={`/catalogo?categoria=${category.id}`}
                  className="rounded-full border border-white/20 px-3 py-1 hover:bg-white/10"
                >
                  {category.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="grid w-full max-w-md gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
            <div className="flex items-center justify-between rounded-lg bg-navy-950/70 px-4 py-3">
              <span className="flex items-center gap-2 text-sm text-navy-200">
                <Database className="h-4 w-4" aria-hidden />
                Datasets publicados
              </span>
              <span className="text-lg font-bold">{total}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-navy-950/70 px-4 py-3">
              <span className="flex items-center gap-2 text-sm text-navy-200">
                <BarChart3 className="h-4 w-4" aria-hidden />
                Tableros públicos
              </span>
              <span className="text-lg font-bold">{dashboards}</span>
            </div>
            <Link
              to="/mapa"
              className="flex items-center justify-between rounded-lg bg-navy-950/70 px-4 py-3 text-sm text-navy-100 hover:bg-navy-950"
            >
              <span className="flex items-center gap-2">
                <MapPinned className="h-4 w-4" aria-hidden />
                Explorar el visor territorial
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-navy-400">Recién publicado</p>
            <h2 className="text-2xl font-bold text-navy-900">Datasets destacados</h2>
          </div>
          <Link to="/catalogo" className="text-sm font-semibold text-plaza-700 hover:underline">
            Ver catálogo
          </Link>
        </div>
        {portal.isLoading ? <p className="mt-4 text-sm text-navy-500">Cargando…</p> : null}
        {portal.isError ? (
          <p className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
            No se pudo cargar el portal.
          </p>
        ) : null}
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(portal.data?.datasets ?? []).map((dataset) => (
            <Link
              key={dataset.id}
              to={`/catalogo/${dataset.id}`}
              className="rounded-xl bg-white p-5 shadow-card transition-shadow hover:shadow-lg"
            >
              <p className="text-[11px] uppercase tracking-widest text-navy-400">
                v{dataset.version} · {dataset.license || 'Sin licencia'}
              </p>
              <h3 className="mt-1 text-lg font-bold text-navy-900">{dataset.name}</h3>
              <p className="mt-2 line-clamp-3 min-h-16 text-sm text-navy-500">
                {dataset.description || 'Sin descripción.'}
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-plaza-700">
                Ver dataset
                <ArrowRight className="h-4 w-4" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {(portal.data?.dashboards ?? []).length > 0 ? (
        <section className="mx-auto max-w-7xl px-5 pb-14">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-2xl font-bold text-navy-900">Tableros públicos</h2>
            <Link to="/tableros" className="text-sm font-semibold text-plaza-700 hover:underline">
              Ver todos
            </Link>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {(portal.data?.dashboards ?? []).map((dashboard) => (
              <Link
                key={dashboard.id}
                to={`/tableros/${dashboard.slug}`}
                className="rounded-xl bg-white p-5 shadow-card hover:shadow-lg"
              >
                <h3 className="font-bold text-navy-900">{dashboard.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-navy-500">
                  {dashboard.description || 'Indicadores publicados.'}
                </p>
                <p className="mt-3 text-xs text-navy-400">{dashboard.widget_count} widgets</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}
