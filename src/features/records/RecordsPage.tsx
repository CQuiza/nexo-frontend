import { useMemo, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Filter, History, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { useDataset } from '@/features/catalog/api'
import {
  RecordApiError,
  useCreateRecord,
  useDeleteRecord,
  useRecordHistory,
  useRecords,
  useUpdateRecord,
  type RecordItem,
  type RecordQuery,
} from './api'
import { Button } from '@/shared/ui/Button'
import { DynamicForm } from '@/shared/forms/DynamicForm'
import { DynamicTable, type DynamicColumn } from '@/shared/tables/DynamicTable'
import { Input } from '@/shared/ui/Input'
import { useToast } from '@/shared/ui/toast-context'
import type { DatasetField, FieldSpec } from '@/features/catalog/api'

const OPERATORS = [
  ['eq', 'igual'],
  ['neq', 'distinto'],
  ['contains', 'contiene'],
  ['gt', 'mayor que'],
  ['gte', 'mayor o igual'],
  ['lt', 'menor que'],
  ['lte', 'menor o igual'],
  ['is_null', 'vacío'],
] as const

const selectClass =
  'h-10 w-full rounded-md border border-navy-200 bg-white px-3 text-sm text-navy-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-100'

function toFieldSpec(field: DatasetField): FieldSpec {
  return {
    name: field.name,
    label: field.label,
    type: field.type,
    required: field.required,
    is_public: field.is_public,
    masking: field.masking,
    help: field.help_text,
    default: field.default_value as FieldSpec['default'],
    options: (field.options ?? []).map((option) => {
      if (typeof option === 'object' && option !== null) {
        const record = option as Record<string, unknown>
        return { value: String(record.value ?? ''), label: String(record.label ?? '') }
      }
      return { value: String(option), label: String(option) }
    }),
    validation: field.validation,
    relation: field.relation
      ? {
          dataset_id: String(field.relation.dataset_id ?? ''),
          display_field: String(field.relation.display_field ?? ''),
          allow_multiple: Boolean(field.relation.allow_multiple),
        }
      : null,
    geo_role: field.geo_role,
    dimension: field.dimension === '3d' ? '3d' : '2d',
    searchable: field.searchable,
    sortable: field.sortable,
    filterable: field.filterable,
    aggregatable: field.aggregatable,
  }
}

function formatValue(field: FieldSpec, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  if (field.type === 'boolean') return value ? 'Sí' : 'No'
  if (field.type === 'select') {
    const option = field.options.find((item) => item.value === String(value))
    return option?.label ?? String(value)
  }
  if (field.type === 'multiselect' && Array.isArray(value)) {
    return value
      .map((item) => field.options.find((option) => option.value === String(item))?.label ?? item)
      .join(', ')
  }
  if (field.type === 'number' || field.type === 'integer') {
    return new Intl.NumberFormat('es-MX').format(Number(value))
  }
  if (field.type === 'date') {
    return new Date(`${value}T00:00:00`).toLocaleDateString('es-MX')
  }
  if (field.type === 'datetime') {
    return new Date(String(value)).toLocaleString('es-MX')
  }
  if (field.type === 'relation') return String(value).slice(0, 8)
  return String(value)
}

function formatGeometry(geometry: RecordItem['geometry']): string {
  if (!geometry) return '—'
  const type = String(geometry.type ?? 'Geometría')
  const coordinates = geometry.coordinates
  if (type === 'Point' && Array.isArray(coordinates)) {
    return `Point ${coordinates.length}D (${coordinates.join(', ')})`
  }
  return type
}

interface EditorState {
  mode: 'create' | 'edit'
  record?: RecordItem
  values: Record<string, unknown>
  geometryText: string
  errors: Record<string, string>
}

export function RecordsPage() {
  const { datasetId } = useParams<{ datasetId: string }>()
  const auth = useAuth()
  const detail = useDataset(datasetId)
  const [query, setQuery] = useState<RecordQuery>({
    q: '',
    filters: [],
    sort: 'updated_at:desc',
    limit: 50,
  })
  const [history, setHistory] = useState<string[]>([])
  const records = useRecords(datasetId, query)
  const createRecord = useCreateRecord(datasetId)
  const updateRecord = useUpdateRecord(datasetId)
  const deleteRecord = useDeleteRecord(datasetId)
  const { pushToast } = useToast()

  const [searchInput, setSearchInput] = useState('')
  const [filterField, setFilterField] = useState('')
  const [filterOp, setFilterOp] = useState('eq')
  const [filterValue, setFilterValue] = useState('')
  const [editor, setEditor] = useState<EditorState | null>(null)
  const [historyRecord, setHistoryRecord] = useState<RecordItem | null>(null)
  const revisions = useRecordHistory(datasetId, historyRecord?.id ?? null)

  async function exportCsv() {
    if (!dataset) return
    try {
      const response = await auth.request(
        `/api/v1/catalog/datasets/${dataset.id}/records/export?format=csv`,
      )
      if (!response.ok) throw new Error('No se pudo exportar.')
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${dataset.slug}-registros.csv`
      link.click()
      URL.revokeObjectURL(url)
    } catch (exc) {
      pushToast({
        title: 'No se pudo exportar',
        description: exc instanceof Error ? exc.message : undefined,
        variant: 'error',
      })
    }
  }

  const dataset = detail.data?.dataset
  const published = detail.data?.published
  const fields = useMemo(
    () => (detail.data?.fields ?? []).map(toFieldSpec),
    [detail.data?.fields],
  )
  const formFields = fields.filter((field) => field.type !== 'geo')
  const geoFields = fields.filter((field) => field.type === 'geo')
  const filterFields = fields.filter((field) => field.filterable)
  const sortFields = fields.filter((field) => field.sortable)

  const columns: DynamicColumn<RecordItem>[] = [
      ...fields.map((field) => ({
        key: field.name,
        header: field.label,
        render: (record: RecordItem) =>
          field.type === 'geo'
            ? formatGeometry(record.geometry)
            : formatValue(field, record.attributes[field.name]),
      })),
      {
        key: 'updated_at',
        header: 'Actualizado',
        render: (record: RecordItem) => new Date(record.updated_at).toLocaleString('es-MX'),
      },
      {
        key: 'actions',
        header: '',
        className: 'text-right',
        render: (record: RecordItem) => (
          <div className="flex justify-end gap-1">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => openEdit(record)}
              disabled={!auth.hasPermission('dataset:write')}
            >
              Editar
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setHistoryRecord(record)}
              aria-label="Historial"
            >
              <History className="h-3.5 w-3.5" aria-hidden />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void remove(record)}
              disabled={!auth.hasPermission('dataset:write')}
              aria-label="Eliminar"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden />
            </Button>
          </div>
        ),
      },
  ]

  if (detail.isLoading) return <p className="text-sm text-navy-500">Cargando dataset…</p>
  if (detail.error || !dataset) {
    return (
      <div className="rounded-xl bg-white p-6 text-sm text-red-700 shadow-card">
        {detail.error instanceof Error ? detail.error.message : 'Dataset no encontrado.'}
      </div>
    )
  }
  if (!published) {
    return (
      <div className="rounded-xl bg-white p-6 text-sm text-navy-600 shadow-card">
        Publica una versión del esquema antes de capturar registros.
      </div>
    )
  }

  function applyFilters(event: FormEvent) {
    event.preventDefault()
    setQuery((current) => ({ ...current, q: searchInput.trim(), cursor: undefined }))
    setHistory([])
  }

  function addFilter() {
    if (!filterField || (filterOp !== 'is_null' && !filterValue)) return
    const value = filterOp === 'is_null' ? 'true' : filterValue
    const spec = `${filterField}:${filterOp}:${value}`
    setQuery((current) => ({
      ...current,
      filters: [...current.filters, spec],
      cursor: undefined,
    }))
    setHistory([])
    setFilterValue('')
  }

  function removeFilter(spec: string) {
    setQuery((current) => ({
      ...current,
      filters: current.filters.filter((item) => item !== spec),
      cursor: undefined,
    }))
    setHistory([])
  }

  function openCreate() {
    setEditor({
      mode: 'create',
      values: {},
      geometryText: geoFields.length ? '{"type": "Point", "coordinates": [-74.1, 4.6]}' : '',
      errors: {},
    })
  }

  function openEdit(record: RecordItem) {
    setEditor({
      mode: 'edit',
      record,
      values: { ...record.attributes },
      geometryText: record.geometry ? JSON.stringify(record.geometry, null, 2) : '',
      errors: {},
    })
  }

  function parseGeometry(): Record<string, unknown> | null {
    if (!editor?.geometryText.trim() || geoFields.length === 0) return null
    return JSON.parse(editor.geometryText) as Record<string, unknown>
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!editor) return
    const errors: Record<string, string> = {}
    for (const field of formFields) {
      if (field.required && (editor.values[field.name] === undefined || editor.values[field.name] === '')) {
        errors[field.name] = 'Este campo es obligatorio.'
      }
    }
    if (geoFields.some((field) => field.required) && !editor.geometryText.trim()) {
      errors.geometry = 'La geometría es obligatoria.'
    }
    let geometry: Record<string, unknown> | null = null
    try {
      geometry = parseGeometry()
    } catch {
      errors.geometry = 'La geometría no es JSON válido.'
    }
    if (Object.keys(errors).length) {
      setEditor({ ...editor, errors })
      return
    }
    try {
      if (editor.mode === 'create') {
        await createRecord.mutateAsync({ attributes: editor.values, geometry })
        pushToast({ title: 'Registro creado', variant: 'success' })
      } else if (editor.record) {
        await updateRecord.mutateAsync({
          recordId: editor.record.id,
          attributes: editor.values,
          geometry,
          expectedRevision: editor.record.revision,
        })
        pushToast({ title: 'Registro actualizado', variant: 'success' })
      }
      setEditor(null)
    } catch (exc) {
      if (exc instanceof RecordApiError) {
        setEditor({ ...editor, errors: exc.errors })
        pushToast({ title: exc.message, variant: 'error' })
      } else {
        pushToast({
          title: exc instanceof Error ? exc.message : 'No se pudo guardar.',
          variant: 'error',
        })
      }
    }
  }

  async function remove(record: RecordItem) {
    if (!window.confirm('¿Eliminar este registro? Se conservará el historial.')) return
    try {
      await deleteRecord.mutateAsync({ recordId: record.id, revision: record.revision })
      pushToast({ title: 'Registro eliminado', variant: 'success' })
    } catch (exc) {
      pushToast({
        title: exc instanceof Error ? exc.message : 'No se pudo eliminar.',
        variant: 'error',
      })
    }
  }

  const page = records.data
  const canWrite = auth.hasPermission('dataset:write')

  return (
    <div className="space-y-6">
      <Link
        to={`/gestion/catalogo/${dataset.id}`}
        className="inline-flex items-center gap-1 text-sm text-navy-500 hover:text-navy-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Volver al dataset
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">
            {dataset.slug} · v{published.version_number}
          </p>
          <h2 className="font-display text-2xl font-bold text-ink-900">Registros</h2>
          <p className="mt-1 text-sm text-navy-500">
            Tabla generada desde el esquema; los campos restringidos solo se muestran a usuarios
            internos.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => void exportCsv()}>
            Exportar CSV
          </Button>
          {canWrite ? (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden />
              Nuevo registro
            </Button>
          ) : null}
        </div>
      </header>

      <section className="rounded-xl bg-white p-5 shadow-card">
        <form className="grid gap-3 md:grid-cols-4" onSubmit={applyFilters}>
          <div className="md:col-span-2">
            <Input
              label="Buscar"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Texto en campos buscables"
            />
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-navy-700">Orden</span>
            <select
              className={selectClass}
              value={query.sort}
              onChange={(event) => {
                setQuery((current) => ({ ...current, sort: event.target.value, cursor: undefined }))
                setHistory([])
              }}
            >
              <option value="updated_at:desc">Actualizado ↓</option>
              <option value="updated_at:asc">Actualizado ↑</option>
              <option value="created_at:desc">Creado ↓</option>
              {sortFields.map((field) => (
                <option key={field.name} value={`${field.name}:asc`}>
                  {field.label} ↑
                </option>
              ))}
              {sortFields.map((field) => (
                <option key={`${field.name}-desc`} value={`${field.name}:desc`}>
                  {field.label} ↓
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <Button type="submit" variant="secondary" className="w-full">
              Aplicar búsqueda
            </Button>
          </div>
        </form>

        <div className="mt-4 flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-navy-600">Campo</span>
            <select
              className={selectClass}
              value={filterField}
              onChange={(event) => setFilterField(event.target.value)}
            >
              <option value="">Filtrar por…</option>
              {filterFields.map((field) => (
                <option key={field.name} value={field.name}>
                  {field.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-navy-600">Operador</span>
            <select
              className={selectClass}
              value={filterOp}
              onChange={(event) => setFilterOp(event.target.value)}
            >
              {OPERATORS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-1 flex-col gap-1.5">
            <span className="text-xs font-medium text-navy-600">Valor</span>
            <input
              className={selectClass}
              value={filterValue}
              onChange={(event) => setFilterValue(event.target.value)}
              disabled={filterOp === 'is_null'}
            />
          </label>
          <Button variant="secondary" onClick={addFilter}>
            <Filter className="h-4 w-4" aria-hidden />
            Agregar
          </Button>
          {query.filters.length ? (
            <Button
              variant="ghost"
              onClick={() =>
                setQuery((current) => ({ ...current, filters: [], cursor: undefined }))
              }
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              Limpiar
            </Button>
          ) : null}
        </div>
        {query.filters.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {query.filters.map((spec) => (
              <button
                key={spec}
                type="button"
                onClick={() => removeFilter(spec)}
                className="rounded-full bg-navy-100 px-3 py-1 text-xs font-mono text-navy-700 hover:bg-navy-200"
              >
                {spec} ✕
              </button>
            ))}
          </div>
        ) : null}
      </section>

      <section className="rounded-xl bg-white p-5 shadow-card">
        {records.isLoading ? <p className="text-sm text-navy-500">Cargando registros…</p> : null}
        {records.error ? (
          <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">
            {records.error instanceof Error ? records.error.message : 'No se pudo consultar.'}
          </p>
        ) : null}
        {page ? (
          <>
            <DynamicTable
              columns={columns}
              rows={page.items}
              rowKey={(record) => record.id}
              empty="Sin registros. Crea el primero o ajusta los filtros."
            />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-navy-500">
              <span>
                {page.total !== null ? `${page.total} registros · ` : ''}
                página de {page.items.length}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={history.length === 0}
                  onClick={() => {
                    const previous = [...history]
                    const cursor = previous.pop() ?? ''
                    setHistory(previous)
                    setQuery((current) => ({ ...current, cursor: cursor || undefined }))
                  }}
                >
                  Anterior
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!page.next_cursor}
                  onClick={() => {
                    setHistory([...history, query.cursor ?? ''])
                    setQuery((current) => ({ ...current, cursor: page.next_cursor ?? undefined }))
                  }}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          </>
        ) : null}
      </section>

      {editor ? (
        <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-navy-900/50 p-4">
          <form
            className="mt-10 w-full max-w-3xl space-y-4 rounded-xl bg-white p-6 shadow-xl"
            onSubmit={submit}
          >
            <div className="flex items-start justify-between">
              <h3 className="text-lg font-bold text-navy-900">
                {editor.mode === 'create' ? 'Nuevo registro' : 'Editar registro'}
              </h3>
              <Button type="button" variant="ghost" onClick={() => setEditor(null)}>
                Cerrar
              </Button>
            </div>
            <DynamicForm
              fields={formFields}
              values={editor.values}
              errors={editor.errors}
              onChange={(name, value) =>
                setEditor((current) =>
                  current
                    ? {
                        ...current,
                        values: { ...current.values, [name]: value },
                        errors: { ...current.errors, [name]: '' },
                      }
                    : current,
                )
              }
            />
            {geoFields.length ? (
              <div>
                <label className="mb-1 block text-sm font-medium text-navy-700">
                  Geometría GeoJSON ({geoFields.map((field) => field.geo_role).join(', ')})
                </label>
                <textarea
                  className="w-full rounded-md border border-navy-200 px-3 py-2 font-mono text-xs"
                  rows={5}
                  value={editor.geometryText}
                  onChange={(event) =>
                    setEditor((current) =>
                      current
                        ? {
                            ...current,
                            geometryText: event.target.value,
                            errors: { ...current.errors, geometry: '' },
                          }
                        : current,
                    )
                  }
                />
                {editor.errors.geometry ? (
                  <p className="mt-1 text-xs text-red-600">{editor.errors.geometry}</p>
                ) : null}
              </div>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setEditor(null)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                loading={createRecord.isPending || updateRecord.isPending}
              >
                Guardar
              </Button>
            </div>
          </form>
        </div>
      ) : null}

      {historyRecord ? (
        <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-navy-900/50 p-4">
          <div className="mt-10 w-full max-w-2xl space-y-3 rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-navy-900">Historial del registro</h3>
              <Button variant="ghost" onClick={() => setHistoryRecord(null)}>
                Cerrar
              </Button>
            </div>
            {revisions.isLoading ? <p className="text-sm text-navy-500">Cargando…</p> : null}
            <ul className="space-y-2">
              {(revisions.data ?? []).map((revision) => (
                <li key={revision.id} className="rounded-md border border-navy-100 p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold uppercase text-navy-700">
                      {revision.operation}
                    </span>
                    <span className="text-xs text-navy-400">
                      {new Date(revision.created_at).toLocaleString('es-MX')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-navy-500">
                    {revision.actor_label ?? 'sistema'} · revisión {revision.id}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  )
}
