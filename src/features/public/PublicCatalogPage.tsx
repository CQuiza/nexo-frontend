import { useEffect, useState, type FormEvent } from 'react'
import { ChevronLeft, ChevronRight, Database, Search } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { usePublicCatalog, usePublicPortal } from '@/features/public/api'
import { useSeo } from '@/features/public/seo'
import { Badge } from '@/shared/ui/Badge'
import { EmptyState } from '@/shared/ui/EmptyState'

const PAGE_SIZE = 12

export function PublicCatalogPage() {
  const [params, setParams] = useSearchParams()
  const portal = usePublicPortal()
  const [query, setQuery] = useState(params.get('q') ?? '')
  const [tag, setTag] = useState(params.get('etiqueta') ?? '')
  const [category, setCategory] = useState(params.get('categoria') ?? '')
  const [page, setPage] = useState(1)
  const catalog = usePublicCatalog({
    q: params.get('q') ?? '',
    tag: params.get('etiqueta') ?? '',
    categoryId: params.get('categoria') ?? '',
    page,
    pageSize: PAGE_SIZE,
  })
  useSeo({
    title: 'Catálogo de datos abiertos',
    description: 'Datasets publicados con metadatos, licencia y descargas.',
  })

  useEffect(() => {
    setPage(1)
  }, [params])

  function submit(event: FormEvent) {
    event.preventDefault()
    const next = new URLSearchParams()
    if (query.trim()) next.set('q', query.trim())
    if (tag.trim()) next.set('etiqueta', tag.trim())
    if (category) next.set('categoria', category)
    setParams(next)
  }

  const total = catalog.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="bg-canvas">
      <div className="mx-auto max-w-shell px-5 pb-14 pt-7 sm:px-8 lg:pb-20">
        <header className="border-b border-ink-900/25 pb-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="micro">Catálogo</p>
              <h1 className="mt-2 font-display text-[clamp(30px,4vw,46px)] font-bold leading-[1.04] tracking-[-0.025em] text-ink-900">
                Datos publicados
              </h1>
              <p className="measure mt-2 text-[13.5px] leading-relaxed text-ink-600">
                Solo datasets activos y públicos. Cada ficha incluye licencia, cobertura y campos
                disponibles.
              </p>
            </div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-500">
              {portal.data ? `${total} resultados · página ${page} de ${pages}` : 'Cargando catálogo'}
            </p>
          </div>
        </header>

        <form
          onSubmit={submit}
          className="mt-6 grid gap-3 border border-line border-t-2 border-t-ink-900 bg-surface p-4 md:grid-cols-[1fr_180px_220px_auto]"
          role="search"
        >
          <label className="flex flex-col gap-1.5">
            <span className="micro">Buscar</span>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                aria-hidden
              />
              <input
                className="h-10 w-full border border-line bg-surface pl-9 pr-2 text-[13px] text-ink-900 placeholder:text-ink-300 focus:border-ink-900 focus:outline-none"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Nombre o descripción"
              />
            </div>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="micro">Etiqueta</span>
            <input
              className="h-10 w-full border border-line bg-surface px-2 text-[13px] text-ink-900 placeholder:text-ink-300 focus:border-ink-900 focus:outline-none"
              value={tag}
              onChange={(event) => setTag(event.target.value)}
              placeholder="territorio"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="micro">Categoría</span>
            <select
              className="h-10 w-full border border-line bg-surface px-2 text-[13px] text-ink-900 focus:border-ink-900 focus:outline-none"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="">Todas</option>
              {(portal.data?.categories ?? []).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="h-10 self-end border border-ink-900 bg-ink-900 px-4 text-[10.5px] font-bold uppercase tracking-[0.1em] text-canvas transition-colors hover:bg-ink-950"
          >
            Filtrar
          </button>
        </form>

        {catalog.isLoading ? (
          <p className="mt-5 text-[13px] text-ink-500">Buscando datasets…</p>
        ) : null}
        {catalog.isError ? (
          <p className="mt-5 border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">
            {catalog.error instanceof Error ? catalog.error.message : 'No se pudo cargar el catálogo.'}
          </p>
        ) : null}
        {!catalog.isLoading && total === 0 ? (
          <div className="mt-6">
            <EmptyState
              title="Sin resultados"
              description="Prueba con otros filtros o términos de búsqueda."
            />
          </div>
        ) : null}

        <div className="mt-6 grid gap-px border border-ink-900/15 bg-ink-900/10 md:grid-cols-2 xl:grid-cols-3">
          {(catalog.data?.items ?? []).map((dataset) => (
            <Link
              key={dataset.id}
              to={`/catalogo/${dataset.id}`}
              className="group flex flex-col bg-surface p-5 transition-colors hover:bg-ink-50"
            >
              <div className="flex items-start justify-between gap-2 border-b border-line-soft pb-2.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-500">
                  v{dataset.version} · {dataset.field_count} campos
                </p>
                <Badge tone="neutral" shape="square">
                  {dataset.license || 'Abierto'}
                </Badge>
              </div>
              <h2 className="mt-3 text-[16px] font-bold leading-snug text-ink-900">
                {dataset.name}
              </h2>
              <p className="mt-2 line-clamp-3 min-h-16 flex-1 text-[12.5px] leading-relaxed text-ink-500">
                {dataset.description || 'Sin descripción.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {dataset.tags.slice(0, 3).map((item) => (
                  <span
                    key={item}
                    className="border border-line px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-500"
                  >
                    {item}
                  </span>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-line-soft pt-3">
                <span className="text-[10.5px] text-ink-400">
                  Actualizado{' '}
                  {dataset.updated_at
                    ? new Date(dataset.updated_at).toLocaleDateString('es-MX')
                    : '—'}
                </span>
                <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-900">
                  Abrir
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {total > PAGE_SIZE ? (
          <nav
            className="mt-6 flex flex-col gap-3 border-t border-ink-900/25 pt-4 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-500 sm:flex-row sm:items-center sm:justify-between"
            aria-label="Paginación"
          >
            <span>
              Página {page} de {pages} · {total} datasets
            </span>
            <div className="flex gap-2">
              <button
                className="inline-flex h-9 items-center gap-1 border border-ink-900/40 bg-surface px-3 text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-900 transition-colors hover:border-ink-900 disabled:opacity-30"
                disabled={page === 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
                Anterior
              </button>
              <button
                className="inline-flex h-9 items-center gap-1 border border-ink-900/40 bg-surface px-3 text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-900 transition-colors hover:border-ink-900 disabled:opacity-30"
                disabled={page >= pages}
                onClick={() => setPage((value) => Math.min(pages, value + 1))}
              >
                Siguiente
                <ChevronRight className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          </nav>
        ) : null}

        <p className="mt-8 flex items-center gap-2 border-t border-ink-900/20 pt-4 text-[11px] text-ink-400">
          <Database className="h-3.5 w-3.5" aria-hidden />
          Los campos restringidos no aparecen en la ficha, la descarga ni la API.
        </p>
      </div>
    </div>
  )
}
