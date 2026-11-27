import { useEffect, useState, type FormEvent } from 'react'
import { ChevronLeft, ChevronRight, Database, Search } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { usePublicCatalog, usePublicPortal } from '@/features/public/api'
import { useSeo } from '@/features/public/seo'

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
    <div className="mx-auto max-w-7xl space-y-6 px-5 py-10">
      <header>
        <p className="text-xs uppercase tracking-widest text-navy-400">Catálogo</p>
        <h1 className="text-3xl font-bold text-navy-900">Datos publicados</h1>
        <p className="mt-2 text-sm text-navy-500">
          Solo datasets activos y públicos. Cada ficha incluye licencia, cobertura y campos
          disponibles.
        </p>
      </header>

      <form
        onSubmit={submit}
        className="grid gap-3 rounded-xl bg-white p-4 shadow-card md:grid-cols-[1fr_180px_220px_auto]"
        role="search"
      >
        <label className="text-sm text-navy-700">
          Buscar
          <div className="relative mt-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400"
              aria-hidden
            />
            <input
              className="h-9 w-full rounded-md border border-navy-200 pl-9 pr-2 text-sm"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Nombre o descripción"
            />
          </div>
        </label>
        <label className="text-sm text-navy-700">
          Etiqueta
          <input
            className="mt-1 h-9 w-full rounded-md border border-navy-200 px-2 text-sm"
            value={tag}
            onChange={(event) => setTag(event.target.value)}
            placeholder="territorio"
          />
        </label>
        <label className="text-sm text-navy-700">
          Categoría
          <select
            className="mt-1 h-9 w-full rounded-md border border-navy-200 px-2 text-sm"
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
          className="mt-6 h-9 rounded-md bg-[var(--tenant-primary)] px-4 text-sm font-semibold text-white hover:opacity-90"
        >
          Filtrar
        </button>
      </form>

      {catalog.isLoading ? <p className="text-sm text-navy-500">Buscando datasets…</p> : null}
      {catalog.isError ? (
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {catalog.error instanceof Error ? catalog.error.message : 'No se pudo cargar el catálogo.'}
        </p>
      ) : null}
      {!catalog.isLoading && total === 0 ? (
        <div className="rounded-xl bg-white p-10 text-center shadow-card">
          <Database className="mx-auto h-8 w-8 text-navy-300" aria-hidden />
          <h2 className="mt-3 text-lg font-bold text-navy-900">Sin resultados</h2>
          <p className="mt-1 text-sm text-navy-500">Prueba con otros filtros o términos.</p>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(catalog.data?.items ?? []).map((dataset) => (
          <Link
            key={dataset.id}
            to={`/catalogo/${dataset.id}`}
            className="flex flex-col rounded-xl bg-white p-5 shadow-card transition-shadow hover:shadow-lg"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[11px] uppercase tracking-widest text-navy-400">
                v{dataset.version} · {dataset.field_count} campos
              </p>
              <span className="rounded-full bg-plaza-50 px-2 py-0.5 text-[10px] font-semibold text-plaza-700">
                {dataset.license || 'Abierto'}
              </span>
            </div>
            <h2 className="mt-1 text-lg font-bold text-navy-900">{dataset.name}</h2>
            <p className="mt-2 line-clamp-3 min-h-16 flex-1 text-sm text-navy-500">
              {dataset.description || 'Sin descripción.'}
            </p>
            <div className="mt-3 flex flex-wrap gap-1">
              {dataset.tags.slice(0, 3).map((item) => (
                <span key={item} className="rounded-full bg-navy-50 px-2 py-0.5 text-[10px] text-navy-500">
                  {item}
                </span>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-navy-400">
              Actualizado {dataset.updated_at ? new Date(dataset.updated_at).toLocaleDateString('es-MX') : '—'}
            </p>
          </Link>
        ))}
      </div>

      {total > PAGE_SIZE ? (
        <nav className="flex items-center justify-between text-sm text-navy-500" aria-label="Paginación">
          <span>
            Página {page} de {pages} · {total} datasets
          </span>
          <div className="flex gap-2">
            <button
              className="inline-flex items-center gap-1 rounded-md border border-navy-200 bg-white px-3 py-1.5 disabled:opacity-40"
              disabled={page === 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
              Anterior
            </button>
            <button
              className="inline-flex items-center gap-1 rounded-md border border-navy-200 bg-white px-3 py-1.5 disabled:opacity-40"
              disabled={page >= pages}
              onClick={() => setPage((value) => Math.min(pages, value + 1))}
            >
              Siguiente
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </nav>
      ) : null}
    </div>
  )
}
