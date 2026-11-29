import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowLeft, ArrowUp, Eye, Plus, Save, Trash2, Wand2 } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import {
  emptyField,
  useCatalog,
  useCreateVersion,
  useDiscardVersion,
  useDataset,
  usePublishVersion,
  useSaveSchema,
  useValidateSchema,
  type DatasetVersion,
  type FieldSpec,
  type SchemaDraft,
} from './api'
import { Button } from '@/shared/ui/Button'
import { DynamicForm } from '@/shared/forms/DynamicForm'
import { Input } from '@/shared/ui/Input'
import { useToast } from '@/shared/ui/toast-context'

const TYPES = [
  ['string', 'Texto corto'],
  ['text', 'Texto largo'],
  ['integer', 'Entero'],
  ['number', 'Número'],
  ['boolean', 'Booleano'],
  ['date', 'Fecha'],
  ['datetime', 'Fecha y hora'],
  ['select', 'Selección'],
  ['multiselect', 'Selección múltiple'],
  ['relation', 'Relación'],
  ['geo', 'Geometría'],
  ['file', 'Archivo'],
] as const

const selectClass =
  'h-10 w-full rounded-md border border-navy-200 bg-white px-3 text-sm text-navy-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-100'

function normalizeOptions(value: unknown): { value: string; label: string }[] {
  if (!Array.isArray(value)) return []
  return value.map((option) => {
    if (typeof option === 'object' && option !== null) {
      const record = option as Record<string, unknown>
      const key = String(record.value ?? '')
      return { value: key, label: String(record.label ?? key) }
    }
    return { value: String(option), label: String(option) }
  })
}

function normalizeField(raw: Record<string, unknown>): FieldSpec {
  const relation = raw.relation as Record<string, unknown> | null | undefined
  return {
    name: String(raw.name ?? ''),
    label: String(raw.label ?? ''),
    type: String(raw.type ?? 'string'),
    required: Boolean(raw.required),
    is_public: Boolean(raw.is_public),
    masking: String(raw.masking ?? 'none'),
    help: String(raw.help_text ?? raw.help ?? ''),
    default: (raw.default_value as FieldSpec['default']) ?? null,
    options: normalizeOptions(raw.options),
    validation: (raw.validation as Record<string, unknown>) ?? {},
    relation: relation
      ? {
          dataset_id: String(relation.dataset_id ?? ''),
          display_field: String(relation.display_field ?? ''),
          allow_multiple: Boolean(relation.allow_multiple),
        }
      : null,
    geo_role: raw.geo_role ? String(raw.geo_role) : null,
    dimension: String(raw.dimension ?? '2d') === '3d' ? '3d' : '2d',
    searchable: Boolean(raw.searchable),
    sortable: Boolean(raw.sortable),
    filterable: Boolean(raw.filterable),
    aggregatable: Boolean(raw.aggregatable),
  }
}

function toDraftSchema(raw: unknown): SchemaDraft {
  const record = (raw ?? {}) as Record<string, unknown>
  const fields = Array.isArray(record.fields)
    ? record.fields.map((field) => normalizeField(field as Record<string, unknown>))
    : []
  return {
    fields,
    unique_key: Array.isArray(record.unique_key) ? record.unique_key.map(String) : [],
    upsert_mode: String(record.upsert_mode ?? 'insert_only'),
    evolution: (record.evolution as Record<string, unknown>) ?? {},
  }
}

function buildEvolution(base: SchemaDraft | null, next: SchemaDraft): Record<string, unknown> {
  if (!base) return {}
  const baseNames = new Set(base.fields.map((field) => field.name))
  const nextNames = new Set(next.fields.map((field) => field.name))
  const removed = [...baseNames].filter((name) => !nextNames.has(name))
  const typeChanges: Record<string, string> = {}
  const compatible = new Set([
    'integer:number',
    'string:text',
    'date:datetime',
    'select:text',
    'select:string',
  ])
  for (const field of next.fields) {
    const previous = base.fields.find((item) => item.name === field.name)
    if (previous && previous.type !== field.type && compatible.has(`${previous.type}:${field.type}`)) {
      typeChanges[field.name] = field.type
    }
  }
  const keyChanged =
    [...base.unique_key].sort().join(',') !== [...next.unique_key].sort().join(',')
  const evolution: Record<string, unknown> = {}
  if (removed.length) evolution.removed_fields = removed
  if (Object.keys(typeChanges).length) evolution.type_changes = typeChanges
  if (keyChanged) evolution.key_change_acknowledged = true
  return evolution
}

export function SchemaBuilderPage() {
  const { datasetId } = useParams<{ datasetId: string }>()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const auth = useAuth()
  const detail = useDataset(datasetId)
  const catalog = useCatalog({ status: 'active' })
  const createVersion = useCreateVersion(datasetId)
  const discardVersion = useDiscardVersion()
  const saveSchema = useSaveSchema(datasetId)
  const validateSchema = useValidateSchema(datasetId)
  const publish = usePublishVersion()
  const { pushToast } = useToast()

  const [schema, setSchema] = useState<SchemaDraft | null>(null)
  const [baseSchema, setBaseSchema] = useState<SchemaDraft | null>(null)
  const [editing, setEditing] = useState<number | null>(null)
  const [values, setValues] = useState<Record<string, unknown>>({})
  const [issues, setIssues] = useState<{ field: string; message: string }[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [dirty, setDirty] = useState(false)
  const loadedVersion = useRef<string | null>(null)

  const version: DatasetVersion | null = useMemo(() => {
    const requested = params.get('version')
    if (requested && detail.data?.draft?.id === requested) return detail.data.draft
    if (requested && detail.data?.published?.id === requested) return detail.data.published
    return detail.data?.draft ?? detail.data?.published ?? null
  }, [detail.data, params])

  const editable = version?.status === 'draft' && auth.hasPermission('dataset:write')

  useEffect(() => {
    if (!version || loadedVersion.current === version.id) return
    loadedVersion.current = version.id
    const next = toDraftSchema(version.schema)
    setSchema(next)
    setDirty(false)
    const published = detail.data?.published
    setBaseSchema(
      published && published.id !== version.id
        ? toDraftSchema(published.schema)
        : version.base_version_id
          ? null
          : null,
    )
  }, [version, detail.data?.published])

  if (detail.isLoading) return <p className="text-sm text-navy-500">Cargando esquema…</p>
  if (detail.error || !detail.data) {
    return (
      <div className="rounded-xl bg-white p-6 text-sm text-red-700 shadow-card">
        {detail.error instanceof Error ? detail.error.message : 'Dataset no encontrado.'}
      </div>
    )
  }
  if (!version || !schema) {
    return (
      <div className="rounded-xl bg-white p-6 text-sm text-navy-600 shadow-card">
        Este dataset no tiene versiones todavía.
      </div>
    )
  }

  const dataset = detail.data.dataset

  function update(next: SchemaDraft) {
    setSchema(next)
    setDirty(true)
  }

  async function startDraft() {
    try {
      const draft = await createVersion.mutateAsync()
      navigate(`/gestion/catalogo/${datasetId}/esquema?version=${draft.id}`)
    } catch (exc) {
      setMessage(exc instanceof Error ? exc.message : 'No se pudo crear el borrador.')
    }
  }

  async function discardDraft() {
    if (
      !version ||
      !window.confirm(
        `¿Descartar el borrador v${version.version_number}? Esta acción no se puede deshacer.`,
      )
    ) {
      return
    }
    setMessage(null)
    try {
      await discardVersion.mutateAsync(version.id)
      pushToast({ title: 'Borrador descartado', variant: 'success' })
      navigate(`/gestion/catalogo/${dataset.id}`)
    } catch (exc) {
      setMessage(exc instanceof Error ? exc.message : 'No se pudo descartar el borrador.')
    }
  }

  function addField() {
    if (!schema) return
    update({ ...schema, fields: [...schema.fields, emptyField()] })
    setEditing(schema.fields.length)
  }

  function updateField(index: number, patch: Partial<FieldSpec>) {
    if (!schema) return
    const fields = schema.fields.map((field, position) =>
      position === index ? { ...field, ...patch } : field,
    )
    update({ ...schema, fields })
  }

  function removeField(index: number) {
    if (!schema) return
    const field = schema.fields[index]
    update({
      ...schema,
      fields: schema.fields.filter((_, position) => position !== index),
      unique_key: schema.unique_key.filter((name) => name !== field.name),
    })
    setEditing(null)
  }

  function move(index: number, delta: number) {
    if (!schema) return
    const target = index + delta
    if (target < 0 || target >= schema.fields.length) return
    const fields = [...schema.fields]
    const [item] = fields.splice(index, 1)
    fields.splice(target, 0, item)
    update({ ...schema, fields })
    setEditing(target)
  }

  function toggleKey(name: string) {
    if (!schema) return
    const nextKey = schema.unique_key.includes(name)
      ? schema.unique_key.filter((item) => item !== name)
      : [...schema.unique_key, name]
    update({ ...schema, unique_key: nextKey })
  }

  function payload() {
    if (!schema) return null
    return {
      fields: schema.fields.map((field) => ({
        name: field.name.trim(),
        label: field.label.trim() || field.name.trim(),
        type: field.type,
        required: field.required,
        is_public: field.is_public,
        masking: field.is_public ? field.masking : 'none',
        searchable: field.searchable,
        sortable: field.sortable,
        filterable: field.filterable,
        aggregatable: field.aggregatable,
        options: field.type === 'select' || field.type === 'multiselect' ? field.options : [],
        validation: field.validation,
        relation: field.type === 'relation' ? field.relation : null,
        geo_role: field.type === 'geo' ? field.geo_role : null,
        dimension: field.type === 'geo' ? field.dimension : undefined,
        default: field.default === '' ? null : field.default,
        help: field.help,
      })),
      unique_key: schema.unique_key,
      upsert_mode: schema.upsert_mode,
      evolution: buildEvolution(baseSchema, schema),
    }
  }

  async function save() {
    const body = payload()
    if (!body || !version) return
    setIssues([])
    setMessage(null)
    try {
      await saveSchema.mutateAsync({ versionId: version.id, schema: body })
      pushToast({ title: 'Esquema guardado', variant: 'success' })
      setDirty(false)
    } catch (exc) {
      setMessage(exc instanceof Error ? exc.message : 'No se pudo guardar el esquema.')
    }
  }

  async function validate() {
    const body = payload()
    if (!body) return
    setMessage(null)
    try {
      const result = await validateSchema.mutateAsync({
        schema: body,
        baseVersionId: detail.data?.published?.id,
      })
      setIssues(result.errors)
      pushToast({
        title: result.valid ? 'Esquema válido' : 'Esquema con errores',
        variant: result.valid ? 'success' : 'error',
      })
    } catch (exc) {
      setMessage(exc instanceof Error ? exc.message : 'No se pudo validar.')
    }
  }

  async function publishDraft() {
    if (!version || dirty) {
      setMessage('Guarda el borrador antes de publicar.')
      return
    }
    try {
      await publish.mutateAsync(version.id)
      pushToast({ title: 'Versión publicada', variant: 'success' })
      setIssues([])
    } catch (exc) {
      setMessage(exc instanceof Error ? exc.message : 'No se pudo publicar.')
    }
  }

  const field = editing !== null ? schema.fields[editing] : null
  const relationDatasets = (catalog.data?.items ?? []).filter(
    (item) => item.dataset.id !== dataset.id,
  )

  return (
    <div className="space-y-6">
      <Link
        to={`/gestion/catalogo/${dataset.id}`}
        className="inline-flex items-center gap-1 text-sm text-navy-500 hover:text-navy-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Volver al dataset
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">
            {dataset.slug} · v{version.version_number}
          </p>
          <h2 className="font-display text-2xl font-bold text-ink-900">Constructor de esquema</h2>
          <p className="mt-1 text-sm text-navy-500">
            {editable
              ? 'Edita los campos; el formulario y las tablas se generan desde este contrato.'
              : 'Esta versión es de solo lectura. Crea un borrador para modificarla.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!editable && version.status === 'published' ? (
            <Button onClick={() => void startDraft()} loading={createVersion.isPending}>
              <Plus className="h-4 w-4" aria-hidden />
              Crear borrador
            </Button>
          ) : null}
          {editable ? (
            <>
              <Button variant="secondary" onClick={() => void validate()} loading={validateSchema.isPending}>
                <Wand2 className="h-4 w-4" aria-hidden />
                Validar
              </Button>
              <Button onClick={() => void save()} loading={saveSchema.isPending} disabled={!dirty}>
                <Save className="h-4 w-4" aria-hidden />
                Guardar
              </Button>
            </>
          ) : null}
          {version.status === 'draft' && auth.hasPermission('dataset:approve') ? (
            <Button variant="secondary" onClick={() => void publishDraft()} loading={publish.isPending}>
              Publicar
            </Button>
          ) : null}
          {version.status === 'draft' && auth.hasPermission('dataset:write') ? (
            <Button
              variant="ghost"
              onClick={() => void discardDraft()}
              loading={discardVersion.isPending}
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              Descartar borrador
            </Button>
          ) : null}
        </div>
      </header>

      {message ? (
        <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">{message}</p>
      ) : null}
      {issues.length > 0 ? (
        <ul className="space-y-1 border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">
          {issues.map((issue, index) => (
            <li key={`${issue.field}-${index}`}>
              <span className="font-mono text-xs">{issue.field}</span>: {issue.message}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="space-y-3 rounded-xl bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-navy-900">Campos ({schema.fields.length})</h3>
            {editable ? (
              <Button size="sm" onClick={addField}>
                <Plus className="h-4 w-4" aria-hidden />
                Agregar campo
              </Button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-md bg-navy-50 p-3 text-sm">
            <label className="flex items-center gap-2">
              <span className="text-navy-700">Modo de carga</span>
              <select
                className={selectClass}
                value={schema.upsert_mode}
                disabled={!editable}
                onChange={(event) => update({ ...schema, upsert_mode: event.target.value })}
              >
                <option value="insert_only">Solo insertar</option>
                <option value="upsert">Upsert por clave</option>
              </select>
            </label>
            <span className="text-xs text-navy-500">
              Clave: {schema.unique_key.length ? schema.unique_key.join(', ') : 'sin definir'}
            </span>
          </div>

          {schema.fields.length === 0 ? (
            <p className="rounded-md border border-dashed border-navy-200 p-4 text-sm text-navy-500">
              Agrega el primer campo para empezar.
            </p>
          ) : null}

          <ul className="space-y-2">
            {schema.fields.map((item, index) => (
              <li
                key={`${item.name}-${index}`}
                className={`rounded-md border p-3 ${
                  editing === index ? 'border-info bg-info/10' : 'border-navy-100'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    className="text-left"
                    onClick={() => setEditing(index)}
                  >
                    <span className="block font-mono text-xs text-navy-500">
                      {item.name || '(sin nombre)'}
                    </span>
                    <span className="block text-sm font-semibold text-navy-900">
                      {item.label || item.name || 'Nuevo campo'}
                    </span>
                    <span className="text-[11px] text-navy-400">
                      {TYPES.find(([key]) => key === item.type)?.[1] ?? item.type}
                      {item.required ? ' · requerido' : ''}
                      {item.is_public ? ' · público' : ' · restringido'}
                      {item.type === 'geo' ? ` · ${item.dimension.toUpperCase()}` : ''}
                      {schema.unique_key.includes(item.name) ? ' · clave' : ''}
                    </span>
                  </button>
                  {editable ? (
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => move(index, -1)}
                        aria-label={`Subir ${item.name}`}
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => move(index, 1)}
                        aria-label={`Bajar ${item.name}`}
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeField(index)}
                        aria-label={`Eliminar ${item.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      </Button>
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-4">
          {field && editing !== null ? (
            <section className="rounded-xl bg-white p-5 shadow-card">
              <h3 className="mb-3 text-base font-bold text-navy-900">Editar campo</h3>
              <form
                className="grid gap-3 md:grid-cols-2"
                onSubmit={(event: FormEvent) => {
                  event.preventDefault()
                  setEditing(null)
                }}
              >
                <Input
                  label="Nombre"
                  value={field.name}
                  onChange={(event) =>
                    updateField(editing, {
                      name: event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
                    })
                  }
                  hint="snake_case, estable."
                  disabled={!editable}
                />
                <Input
                  label="Etiqueta"
                  value={field.label}
                  onChange={(event) => updateField(editing, { label: event.target.value })}
                  disabled={!editable}
                />
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium text-navy-700">Tipo</span>
                  <select
                    className={selectClass}
                    value={field.type}
                    disabled={!editable}
                    onChange={(event) =>
                      updateField(editing, {
                        type: event.target.value,
                        relation:
                          event.target.value === 'relation'
                            ? { dataset_id: '', display_field: '', allow_multiple: false }
                            : null,
                        geo_role: event.target.value === 'geo' ? 'point' : null,
                      })
                    }
                  >
                    {TYPES.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <Input
                  label="Ayuda"
                  value={field.help}
                  onChange={(event) => updateField(editing, { help: event.target.value })}
                  disabled={!editable}
                />
                {field.type === 'select' || field.type === 'multiselect' ? (
                  <div className="md:col-span-2">
                    <label className="mb-1 block text-sm font-medium text-navy-700">
                      Opciones (una por línea, valor|etiqueta)
                    </label>
                    <textarea
                      className="w-full rounded-md border border-navy-200 px-3 py-2 text-sm"
                      rows={3}
                      disabled={!editable}
                      value={field.options.map((option) => `${option.value}|${option.label}`).join('\n')}
                      onChange={(event) =>
                        updateField(editing, {
                          options: event.target.value
                            .split('\n')
                            .map((line) => line.trim())
                            .filter(Boolean)
                            .map((line) => {
                              const [value, label] = line.split('|')
                              return { value: value.trim(), label: (label ?? value).trim() }
                            }),
                        })
                      }
                    />
                  </div>
                ) : null}
                {field.type === 'relation' ? (
                  <div className="grid gap-3 md:col-span-2 md:grid-cols-2">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm font-medium text-navy-700">Dataset destino</span>
                      <select
                        className={selectClass}
                        value={field.relation?.dataset_id ?? ''}
                        disabled={!editable}
                        onChange={(event) =>
                          updateField(editing, {
                            relation: {
                              dataset_id: event.target.value,
                              display_field: field.relation?.display_field ?? '',
                              allow_multiple: field.relation?.allow_multiple ?? false,
                            },
                          })
                        }
                      >
                        <option value="">Selecciona…</option>
                        {relationDatasets.map((item) => (
                          <option key={item.dataset.id} value={item.dataset.id}>
                            {item.dataset.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Input
                      label="Campo de despliegue"
                      value={field.relation?.display_field ?? ''}
                      disabled={!editable}
                      onChange={(event) =>
                        updateField(editing, {
                          relation: {
                            dataset_id: field.relation?.dataset_id ?? '',
                            display_field: event.target.value,
                            allow_multiple: field.relation?.allow_multiple ?? false,
                          },
                        })
                      }
                    />
                  </div>
                ) : null}
                {field.type === 'geo' ? (
                  <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-navy-700">Rol geométrico</span>
                    <select
                      className={selectClass}
                      value={field.geo_role ?? 'point'}
                      disabled={!editable}
                      onChange={(event) => updateField(editing, { geo_role: event.target.value })}
                    >
                      <option value="point">Punto</option>
                      <option value="line">Línea</option>
                      <option value="polygon">Polígono</option>
                      <option value="multipolygon">Multi-polígono</option>
                    </select>
                  </label>
                ) : null}
                {field.type === 'geo' ? (
                  <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-navy-700">Dimensión</span>
                    <select
                      className={selectClass}
                      value={field.dimension}
                      disabled={!editable}
                      onChange={(event) =>
                        updateField(editing, {
                          dimension: event.target.value === '3d' ? '3d' : '2d',
                        })
                      }
                    >
                      <option value="2d">2D</option>
                      <option value="3d">3D</option>
                    </select>
                  </label>
                ) : null}
                <Input
                  label="Valor por defecto"
                  value={field.default === null ? '' : String(field.default)}
                  disabled={!editable}
                  onChange={(event) => updateField(editing, { default: event.target.value })}
                />
                <div className="flex flex-wrap gap-4 md:col-span-2">
                  <label className="flex items-center gap-2 text-sm text-navy-700">
                    <input
                      type="checkbox"
                      checked={field.required}
                      disabled={!editable}
                      onChange={(event) =>
                        updateField(editing, { required: event.target.checked })
                      }
                    />
                    Requerido
                  </label>
                  <label className="flex items-center gap-2 text-sm text-navy-700">
                    <input
                      type="checkbox"
                      checked={field.is_public}
                      disabled={!editable}
                      onChange={(event) =>
                        updateField(editing, {
                          is_public: event.target.checked,
                          masking: event.target.checked ? field.masking : 'none',
                        })
                      }
                    />
                    Público
                  </label>
                  <label className="flex items-center gap-2 text-sm text-navy-700">
                    <input
                      type="checkbox"
                      checked={schema.unique_key.includes(field.name)}
                      disabled={!editable || !field.name}
                      onChange={() => toggleKey(field.name)}
                    />
                    Clave única
                  </label>
                  {field.is_public ? (
                    <label className="flex items-center gap-2 text-sm text-navy-700">
                      Masking
                      <select
                        className={selectClass}
                        value={field.masking}
                        disabled={!editable}
                        onChange={(event) =>
                          updateField(editing, { masking: event.target.value })
                        }
                      >
                        <option value="none">Ninguno</option>
                        <option value="redact">Redactar</option>
                        <option value="partial">Parcial</option>
                        <option value="hash">Hash</option>
                      </select>
                    </label>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-4 md:col-span-2">
                  {(
                    [
                      ['searchable', 'Buscable'],
                      ['sortable', 'Ordenable'],
                      ['filterable', 'Filtrable'],
                      ['aggregatable', 'Agregable'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 text-sm text-navy-700">
                      <input
                        type="checkbox"
                        checked={field[key]}
                        disabled={!editable}
                        onChange={(event) =>
                          updateField(editing, { [key]: event.target.checked })
                        }
                      />
                      {label}
                    </label>
                  ))}
                </div>
                <div className="flex justify-end gap-2 md:col-span-2">
                  <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                    Listo
                  </Button>
                </div>
              </form>
            </section>
          ) : null}

          <section className="rounded-xl bg-white p-5 shadow-card">
            <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-navy-900">
              <Eye className="h-4 w-4 text-plaza-600" aria-hidden />
              Vista previa del formulario
            </h3>
            <DynamicForm
              fields={schema.fields.filter((item) => item.name)}
              values={values}
              readOnly={!editable}
              onChange={(name, value) =>
                setValues((current) => ({ ...current, [name]: value }))
              }
            />
          </section>
        </div>
      </div>
    </div>
  )
}
