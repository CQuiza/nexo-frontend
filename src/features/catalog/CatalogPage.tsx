import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Database, Plus, Search } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { useCategories, useCatalog, type CatalogItem } from './api'
import { useDependencies } from '@/features/settings/api'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { Input } from '@/shared/ui/Input'

const selectClass =
  'h-10 w-full rounded-md border border-navy-200 bg-white px-3 text-sm text-navy-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-100'

function VisibilityBadge({ visibility }: { visibility: string }) {
  const styles: Record<string, string> = {
    public: 'bg-success/10 text-success',
    internal: 'bg-info/10 text-info',
    private: 'bg-navy-100 text-navy-600',
  }
  const labels: Record<string, string> = {
    public: 'Público',
    internal: 'Interno',
    private: 'Privado',
  }
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${styles[visibility]}`}>
      {labels[visibility] ?? visibility}
    </span>
  )
}

function VersionBadge({ item }: { item: CatalogItem }) {
  if (item.published_version) {
    return (
      <span className="rounded-full bg-ink-50 px-2 py-0.5 text-[11px] font-semibold text-ink-600">
        v{item.published_version.version_number} publicada
      </span>
    )
  }
  if (item.draft_version) {
    return (
      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
        v{item.draft_version.version_number} borrador
      </span>
    )
  }
  return null
}

export function CatalogPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [queryInput, setQueryInput] = useState('')
  const [filters, setFilters] = useState({
    q: '',
    status: 'active',
    visibility: '',
    dependencyId: '',
    categoryId: '',
  })
  const catalog = useCatalog(filters)
  const dependencies = useDependencies()
  const categories = useCategories()

  function applyFilters(event: FormEvent) {
    event.preventDefault()
    setFilters((current) => ({ ...current, q: queryInput.trim() }))
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">Catálogo</p>
          <h2 className="font-display text-2xl font-bold text-ink-900">Datasets</h2>
          <p className="mt-1 text-sm text-navy-500">
            Activos de datos de la organización, con su esquema y versión vigente.
          </p>
        </div>
        {auth.hasPermission('dataset:write') ? (
          <Button onClick={() => navigate('/gestion/catalogo/nuevo')}>
            <Plus className="h-4 w-4" aria-hidden />
            Nuevo dataset
          </Button>
        ) : null}
      </header>

      <section className="rounded-xl bg-white p-5 shadow-card">
        <form className="grid gap-3 md:grid-cols-6" onSubmit={applyFilters}>
          <div className="md:col-span-2">
            <Input
              label="Buscar"
              value={queryInput}
              onChange={(event) => setQueryInput(event.target.value)}
              placeholder="Nombre, slug o descripción"
            />
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-navy-700">Estado</span>
            <select
              className={selectClass}
              value={filters.status}
              onChange={(event) =>
                setFilters((current) => ({ ...current, status: event.target.value }))
              }
            >
              <option value="active">Activos</option>
              <option value="archived">Archivados</option>
              <option value="">Todos</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-navy-700">Visibilidad</span>
            <select
              className={selectClass}
              value={filters.visibility}
              onChange={(event) =>
                setFilters((current) => ({ ...current, visibility: event.target.value }))
              }
            >
              <option value="">Todas</option>
              <option value="public">Público</option>
              <option value="internal">Interno</option>
              <option value="private">Privado</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-navy-700">Dependencia</span>
            <select
              className={selectClass}
              value={filters.dependencyId}
              onChange={(event) =>
                setFilters((current) => ({ ...current, dependencyId: event.target.value }))
              }
            >
              <option value="">Todas</option>
              {(dependencies.data ?? []).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-navy-700">Categoría</span>
            <select
              className={selectClass}
              value={filters.categoryId}
              onChange={(event) =>
                setFilters((current) => ({ ...current, categoryId: event.target.value }))
              }
            >
              <option value="">Todas</option>
              {(categories.data ?? []).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end md:col-span-6">
            <Button type="submit" variant="secondary">
              <Search className="h-4 w-4" aria-hidden />
              Aplicar filtros
            </Button>
          </div>
        </form>
      </section>

      {catalog.isLoading ? <p className="text-sm text-navy-500">Cargando catálogo…</p> : null}
      {catalog.error ? (
        <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">
          {catalog.error instanceof Error ? catalog.error.message : 'No se pudo cargar.'}
        </p>
      ) : null}

      {!catalog.isLoading && (catalog.data?.items.length ?? 0) === 0 ? (
        <EmptyState
          title="Sin datasets"
          description="Crea el primero o ajusta los filtros."
          action={
            auth.hasPermission('dataset:write') ? (
              <Button onClick={() => navigate('/gestion/catalogo/nuevo')}>
                Crear dataset
              </Button>
            ) : undefined
          }
        />
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(catalog.data?.items ?? []).map((item) => (
          <Link
            key={item.dataset.id}
            to={`/gestion/catalogo/${item.dataset.id}`}
            className="group flex h-full flex-col rounded-xl bg-white p-5 shadow-card transition-shadow hover:shadow-lg"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy-900 text-white">
                <Database className="h-4 w-4" aria-hidden />
              </span>
              <div className="flex flex-wrap justify-end gap-1">
                <VisibilityBadge visibility={item.dataset.visibility} />
                <VersionBadge item={item} />
              </div>
            </div>
            <h3 className="mt-3 text-base font-bold text-navy-900 group-hover:text-accent-700">
              {item.dataset.name}
            </h3>
            <p className="mt-1 line-clamp-2 text-sm text-navy-500">
              {item.dataset.description || 'Sin descripción.'}
            </p>
            <div className="mt-auto flex items-center justify-between pt-4 text-xs text-navy-400">
              <span className="font-mono">{item.dataset.slug}</span>
              <span>
                {item.field_count} campos
                {item.dataset.status === 'archived' ? ' · archivado' : ''}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
