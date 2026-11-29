import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Archive,
  ArrowLeft,
  Database,
  ExternalLink,
  FileJson,
  GitBranch,
  GitPullRequest,
  Landmark,
  Pencil,
  Send,
  Settings2,
  Table2,
  Tag,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import {
  useArchiveDataset,
  useCategories,
  useCreateVersion,
  useDataset,
  useDiscardVersion,
  usePublishVersion,
  useUpdateDataset,
  type DatasetField,
  type VersionSummary,
} from './api'
import { useDependencies } from '@/features/settings/api'
import { Button } from '@/shared/ui/Button'
import { DynamicTable, type DynamicColumn } from '@/shared/tables/DynamicTable'
import { useToast } from '@/shared/ui/toast-context'

const visibilityLabels: Record<string, string> = {
  public: 'Público',
  internal: 'Interno',
  private: 'Privado',
}

const typeLabels: Record<string, string> = {
  string: 'Texto corto',
  text: 'Texto largo',
  integer: 'Entero',
  number: 'Número',
  boolean: 'Booleano',
  date: 'Fecha',
  datetime: 'Fecha y hora',
  select: 'Selección',
  multiselect: 'Selección múltiple',
  relation: 'Relación',
  geo: 'Geometría',
  file: 'Archivo',
}

const fieldClass =
  'h-10 w-full rounded-md border border-navy-200 px-3 text-sm text-navy-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-100'

export function DatasetDetailPage() {
  const { datasetId } = useParams<{ datasetId: string }>()
  const auth = useAuth()
  const navigate = useNavigate()
  const detail = useDataset(datasetId)
  const dependencies = useDependencies()
  const categories = useCategories()
  const createVersion = useCreateVersion(datasetId)
  const discardVersion = useDiscardVersion()
  const publish = usePublishVersion()
  const archive = useArchiveDataset(datasetId)
  const update = useUpdateDataset(datasetId)
  const { pushToast } = useToast()
  const [actionError, setActionError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    name: '',
    description: '',
    visibility: 'internal',
    license: '',
    tags: '',
  })

  if (detail.isLoading) return <p className="text-sm text-navy-500">Cargando dataset…</p>
  if (detail.error || !detail.data) {
    return (
      <div className="mx-auto max-w-lg rounded-xl bg-white p-8 text-center shadow-card">
        <h2 className="text-xl font-bold text-navy-900">Dataset no encontrado</h2>
        <p className="mt-2 text-sm text-navy-500">
          {detail.error instanceof Error
            ? detail.error.message
            : 'No existe o no tienes acceso a este dataset.'}
        </p>
        <Link
          to="/gestion/catalogo"
          className="mt-4 inline-block text-sm font-semibold text-accent-700 underline"
        >
          Volver al catálogo
        </Link>
      </div>
    )
  }

  const dataset = detail.data.dataset
  const draft = detail.data.draft
  const published = detail.data.published
  const fields = detail.data.fields ?? []
  const canWrite = auth.hasPermission('dataset:write')
  const canApprove = auth.hasPermission('dataset:approve')
  const dependencyName =
    dependencies.data?.find((item) => item.id === dataset.dependency_id)?.name ?? 'Sin dependencia'
  const categoryName =
    categories.data?.find((item) => item.id === dataset.category_id)?.name ?? 'Sin categoría'

  async function openBuilder() {
    setActionError(null)
    try {
      if (draft) {
        navigate(`/gestion/catalogo/${dataset.id}/esquema`)
        return
      }
      const version = await createVersion.mutateAsync()
      navigate(`/gestion/catalogo/${dataset.id}/esquema?version=${version.id}`)
    } catch (exc) {
      setActionError(exc instanceof Error ? exc.message : 'No se pudo crear el borrador.')
    }
  }

  async function publishDraft() {
    if (!draft || !window.confirm(`¿Publicar la versión ${draft.version_number}?`)) return
    setActionError(null)
    try {
      await publish.mutateAsync(draft.id)
      pushToast({ title: `Versión ${draft.version_number} publicada`, variant: 'success' })
    } catch (exc) {
      setActionError(exc instanceof Error ? exc.message : 'No se pudo publicar.')
    }
  }

  async function discardDraft() {
    if (
      !draft ||
      !window.confirm(
        `¿Descartar el borrador v${draft.version_number}? Esta acción no se puede deshacer.`,
      )
    ) {
      return
    }
    setActionError(null)
    try {
      await discardVersion.mutateAsync(draft.id)
      pushToast({ title: `Borrador v${draft.version_number} descartado`, variant: 'success' })
    } catch (exc) {
      setActionError(exc instanceof Error ? exc.message : 'No se pudo descartar el borrador.')
    }
  }

  function openEdit() {
    if (!dataset) return
    setForm({
      name: dataset.name,
      description: dataset.description,
      visibility: dataset.visibility,
      license: dataset.license,
      tags: dataset.tags.join(', '),
    })
    setActionError(null)
    setEditing(true)
  }

  async function saveMetadata() {
    setActionError(null)
    try {
      await update.mutateAsync({
        name: form.name.trim(),
        description: form.description.trim(),
        visibility: form.visibility,
        license: form.license.trim(),
        tags: form.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
      })
      setEditing(false)
      pushToast({ title: 'Dataset actualizado', variant: 'success' })
    } catch (exc) {
      setActionError(exc instanceof Error ? exc.message : 'No se pudo actualizar el dataset.')
    }
  }

  async function archiveDataset() {
    if (!window.confirm(`¿Archivar ${dataset.name}? Dejará de aparecer en el catálogo activo.`)) {
      return
    }
    setActionError(null)
    try {
      await archive.mutateAsync()
      pushToast({ title: 'Dataset archivado', variant: 'success' })
    } catch (exc) {
      setActionError(exc instanceof Error ? exc.message : 'No se pudo archivar.')
    }
  }

  const versionColumns: DynamicColumn<VersionSummary>[] = [
    {
      key: 'version_number',
      header: 'Versión',
      render: (version) => <span className="font-semibold">v{version.version_number}</span>,
    },
    {
      key: 'status',
      header: 'Estado',
      render: (version) => (
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
            version.status === 'published'
              ? 'bg-success/10 text-success'
              : version.status === 'draft'
                ? 'bg-amber-50 text-amber-700'
                : 'bg-navy-100 text-navy-500'
          }`}
        >
          {version.status}
        </span>
      ),
    },
    {
      key: 'published_at',
      header: 'Publicada',
      render: (version) =>
        version.published_at ? new Date(version.published_at).toLocaleDateString('es-MX') : '—',
    },
  ]

  const fieldColumns: DynamicColumn<DatasetField>[] = [
    {
      key: 'name',
      header: 'Campo',
      render: (field) => (
        <div>
          <span className="font-mono text-xs text-navy-700">{field.name}</span>
          <span className="block text-[11px] text-navy-400">{field.label}</span>
        </div>
      ),
    },
    { key: 'type', header: 'Tipo', render: (field) => typeLabels[field.type] ?? field.type },
    {
      key: 'dimension',
      header: 'Dim.',
      render: (field) => (field.type === 'geo' ? field.dimension.toUpperCase() : '—'),
    },
    { key: 'required', header: 'Req.', render: (field) => (field.required ? 'Sí' : '—') },
    {
      key: 'is_public',
      header: 'Público',
      render: (field) => (field.is_public ? 'Sí' : 'Restringido'),
    },
    { key: 'is_key', header: 'Clave', render: (field) => (field.is_key ? 'Sí' : '—') },
  ]

  return (
    <div className="space-y-6">
      <Link
        to="/gestion/catalogo"
        className="inline-flex items-center gap-1 text-sm text-navy-500 hover:text-navy-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Volver al catálogo
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-navy-900 text-white">
            <Database className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">{dataset.slug}</p>
            <h2 className="font-display text-2xl font-bold text-ink-900">{dataset.name}</h2>
            <p className="mt-1 max-w-2xl text-sm text-navy-500">
              {dataset.description || 'Sin descripción.'}
            </p>
            <div className="mt-2 flex flex-wrap gap-1">
              <span className="rounded-full bg-info/10 px-2 py-0.5 text-[11px] font-semibold text-info">
                {visibilityLabels[dataset.visibility] ?? dataset.visibility}
              </span>
              {published ? (
                <span className="rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-semibold text-success">
                  v{published.version_number} publicada
                </span>
              ) : (
                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                  sin publicar
                </span>
              )}
              {draft ? (
                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                  borrador v{draft.version_number}
                </span>
              ) : null}
              {dataset.status === 'archived' ? (
                <span className="rounded-full bg-navy-100 px-2 py-0.5 text-[11px] font-semibold text-navy-500">
                  archivado
                </span>
              ) : null}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/gestion/catalogo/${dataset.id}/registros`}
            className="inline-flex items-center gap-2 rounded-md border border-navy-200 px-4 py-2 text-sm font-semibold text-navy-700 hover:bg-navy-50"
          >
            <Table2 className="h-4 w-4" aria-hidden />
            Registros
          </Link>
          <Link
            to={`/gestion/gobernanza?dataset=${dataset.id}`}
            className="inline-flex items-center gap-2 rounded-md border border-navy-200 px-4 py-2 text-sm font-semibold text-navy-700 hover:bg-navy-50"
          >
            <GitPullRequest className="h-4 w-4" aria-hidden />
            Gobernanza
          </Link>
          {canWrite ? (
            <Button variant="secondary" onClick={openEdit}>
              <Settings2 className="h-4 w-4" aria-hidden />
              Editar datos
            </Button>
          ) : null}
          {canWrite ? (
            <Link
              to={`/gestion/catalogo/${dataset.id}/ingesta`}
              className="inline-flex items-center gap-2 rounded-md border border-navy-200 px-4 py-2 text-sm font-semibold text-navy-700 hover:bg-navy-50"
            >
              <UploadCloud className="h-4 w-4" aria-hidden />
              Ingesta
            </Link>
          ) : null}
          {canWrite ? (
            <Button variant="secondary" onClick={() => void openBuilder()}>
              <Pencil className="h-4 w-4" aria-hidden />
              {draft ? 'Editar esquema' : 'Crear borrador'}
            </Button>
          ) : null}
          {draft && canApprove ? (
            <Button onClick={() => void publishDraft()} loading={publish.isPending}>
              <Send className="h-4 w-4" aria-hidden />
              Publicar v{draft.version_number}
            </Button>
          ) : null}
          {draft && canWrite ? (
            <Button
              variant="ghost"
              onClick={() => void discardDraft()}
              loading={discardVersion.isPending}
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              Descartar borrador
            </Button>
          ) : null}
          {canWrite && dataset.status === 'active' ? (
            <Button
              variant="danger"
              onClick={() => void archiveDataset()}
              loading={archive.isPending}
            >
              <Archive className="h-4 w-4" aria-hidden />
              Archivar
            </Button>
          ) : null}
        </div>
      </header>

      {editing ? (
        <section className="rounded-xl bg-white p-5 shadow-card">
          <h3 className="text-base font-bold text-navy-900">Editar dataset</h3>
          <p className="mt-1 text-sm text-navy-500">
            Nombre, descripción, visibilidad, licencia y etiquetas.
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <label className="text-sm text-navy-700">
              Nombre
              <input
                className={`${fieldClass} mt-1`}
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              />
            </label>
            <label className="text-sm text-navy-700">
              Visibilidad
              <select
                className={`${fieldClass} mt-1`}
                value={form.visibility}
                onChange={(event) =>
                  setForm((current) => ({ ...current, visibility: event.target.value }))
                }
              >
                <option value="private">Privado</option>
                <option value="internal">Interno</option>
                <option value="public">Público</option>
              </select>
            </label>
            <label className="text-sm text-navy-700">
              Licencia
              <input
                className={`${fieldClass} mt-1`}
                value={form.license}
                onChange={(event) =>
                  setForm((current) => ({ ...current, license: event.target.value }))
                }
              />
            </label>
            <label className="text-sm text-navy-700">
              Etiquetas separadas por coma
              <input
                className={`${fieldClass} mt-1`}
                value={form.tags}
                onChange={(event) => setForm((current) => ({ ...current, tags: event.target.value }))}
              />
            </label>
            <label className="text-sm text-navy-700 md:col-span-2">
              Descripción
              <textarea
                className="mt-1 w-full rounded-md border border-navy-200 p-2 text-sm text-navy-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-100"
                rows={4}
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({ ...current, description: event.target.value }))
                }
              />
            </label>
          </div>
          <div className="mt-4 flex gap-2">
            <Button onClick={() => void saveMetadata()} loading={update.isPending}>
              Guardar cambios
            </Button>
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Cancelar
            </Button>
          </div>
        </section>
      ) : null}

      {actionError ? (
        <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">{actionError}</p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-xl bg-white p-5 shadow-card lg:col-span-2">
          <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-navy-900">
            <Landmark className="h-4 w-4 text-plaza-600" aria-hidden />
            Metadatos
          </h3>
          <dl className="grid gap-3 text-sm md:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-navy-400">Dependencia</dt>
              <dd className="text-navy-800">{dependencyName}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-navy-400">Categoría</dt>
              <dd className="text-navy-800">{categoryName}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-navy-400">Licencia</dt>
              <dd className="text-navy-800">{dataset.license || 'No definida'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-navy-400">Actualizado</dt>
              <dd className="text-navy-800">
                {dataset.updated_at
                  ? new Date(dataset.updated_at).toLocaleString('es-MX')
                  : '—'}
              </dd>
            </div>
            <div className="md:col-span-2">
              <dt className="text-xs uppercase tracking-wide text-navy-400">Tema DCAT</dt>
              <dd className="text-navy-800">
                {String((dataset.dcat as Record<string, unknown>).theme || 'Sin tema')}
              </dd>
            </div>
          </dl>
          {dataset.tags.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-1">
              <Tag className="h-3.5 w-3.5 text-navy-400" aria-hidden />
              {dataset.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-navy-50 px-2 py-0.5 text-[11px] text-navy-500"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </section>

        <section className="rounded-xl bg-white p-5 shadow-card">
          <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-navy-900">
            <GitBranch className="h-4 w-4 text-plaza-600" aria-hidden />
            Versiones
          </h3>
          <DynamicTable
            columns={versionColumns}
            rows={detail.data.versions ?? []}
            rowKey={(version) => version.id}
            empty="Sin versiones."
          />
          {dataset.visibility === 'public' && published ? (
            <a
              href={`/api/v1/public/catalog/${dataset.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent-700 hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              Ver vista pública
            </a>
          ) : null}
        </section>
      </div>

      <section className="rounded-xl bg-white p-5 shadow-card">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-bold text-navy-900">
            <FileJson className="h-4 w-4 text-plaza-600" aria-hidden />
            Campos del esquema
          </h3>
          <span className="text-xs text-navy-400">{fields.length} campos</span>
        </div>
        <DynamicTable
          columns={fieldColumns}
          rows={fields}
          rowKey={(field) => field.id}
          empty="Este dataset aún no tiene campos. Edita el esquema para agregarlos."
        />
      </section>
    </div>
  )
}
