import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BarChart3,
  Download,
  Plus,
  Send,
  Trash2,
} from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { useCatalog, useDataset, type DatasetField } from '@/features/catalog/api'
import {
  downloadExport,
  useAddWidget,
  useArchiveDashboard,
  useDashboard,
  useDashboardData,
  useDeleteWidget,
  usePreviewWidget,
  usePublishDashboard,
  useRequestExport,
  useUpdateDashboard,
  useUpdateWidget,
  type ExportJob,
  type WidgetResult,
  type WidgetType,
} from './api'
import { DashboardGrid } from './DashboardGrid'
import { WidgetRenderer } from './WidgetRenderer'
import { Button } from '@/shared/ui/Button'
import { useToast } from '@/shared/ui/toast-context'

const TYPE_LABELS: Record<WidgetType, string> = {
  kpi: 'KPI',
  bar: 'Barras',
  line: 'Línea',
  pie: 'Pastel',
  table: 'Tabla',
  map: 'Mapa',
}

const CREATABLE_TYPES: WidgetType[] = ['kpi', 'bar', 'line', 'pie', 'table']

function publicFields(fields: DatasetField[]): DatasetField[] {
  return fields.filter(
    (field) =>
      field.is_public &&
      (field.masking ?? 'none') === 'none' &&
      !['geo', 'file'].includes(field.type),
  )
}

function sleep(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

export function DashboardPage() {
  const { dashboardId } = useParams<{ dashboardId: string }>()
  const auth = useAuth()
  const detail = useDashboard(dashboardId)
  const catalog = useCatalog({ status: 'active' })
  const update = useUpdateDashboard(dashboardId)
  const addWidget = useAddWidget(dashboardId)
  const deleteWidget = useDeleteWidget(dashboardId)
  const updateWidget = useUpdateWidget(dashboardId)
  const publish = usePublishDashboard(dashboardId)
  const archive = useArchiveDashboard(dashboardId)
  const preview = usePreviewWidget()
  const requestExport = useRequestExport(dashboardId)
  const { pushToast } = useToast()

  const [datasetId, setDatasetId] = useState('')
  const dataset = useDataset(datasetId || undefined)
  const fields = useMemo(() => publicFields(dataset.data?.fields ?? []), [dataset.data?.fields])
  const [filters, setFilters] = useState('')
  const [globalFilters, setGlobalFilters] = useState('')
  const activeFilters = globalFilters
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
  const data = useDashboardData(dashboardId, activeFilters)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [visibility, setVisibility] = useState<'private' | 'internal' | 'public'>('private')
  const [widgetType, setWidgetType] = useState<WidgetType>('kpi')
  const [widgetTitle, setWidgetTitle] = useState('')
  const [aggregation, setAggregation] = useState('count')
  const [field, setField] = useState('')
  const [groupBy, setGroupBy] = useState('')
  const [bucket, setBucket] = useState('')
  const [limit, setLimit] = useState(20)
  const [columns, setColumns] = useState<string[]>([])
  const [previewResult, setPreviewResult] = useState<WidgetResult | null>(null)
  const [editingWidget, setEditingWidget] = useState<{
    id: string
    description: string
  } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    if (!detail.data) return
    setTitle(detail.data.dashboard.title)
    setDescription(detail.data.dashboard.description)
    setVisibility(detail.data.dashboard.visibility)
  }, [detail.data])

  useEffect(() => {
    setPreviewResult(null)
  }, [datasetId, widgetType, aggregation, field, groupBy, bucket, limit, columns, filters])

  const canWrite = auth.hasPermission('analytics:write')
  const canPublish = auth.hasPermission('analytics:publish')
  const canExport = auth.hasPermission('analytics:export')
  const dashboard = detail.data?.dashboard

  if (detail.isLoading) return <p className="text-sm text-navy-500">Cargando tablero…</p>
  if (detail.error || !dashboard) {
    return (
      <div className="rounded-xl bg-white p-6 text-sm text-red-700 shadow-card">
        {detail.error instanceof Error ? detail.error.message : 'Tablero no encontrado.'}
      </div>
    )
  }

  const groupable = fields.filter((item) => !['multiselect', 'relation'].includes(item.type))
  const numeric = fields.filter((item) => ['integer', 'number'].includes(item.type))
  const temporal = fields.filter((item) => ['date', 'datetime'].includes(item.type))
  const metricFields = aggregation === 'sum' || aggregation === 'avg' ? numeric : fields

  function config() {
    return {
      aggregation,
      field: aggregation === 'count' ? null : field || null,
      group_by: widgetType === 'kpi' || widgetType === 'table' ? null : groupBy || null,
      bucket: bucket || null,
      filters: filters
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      limit,
      columns,
    }
  }

  async function saveDashboard() {
    setError(null)
    try {
      await update.mutateAsync({ title, description, visibility })
      pushToast({ title: 'Tablero actualizado', variant: 'success' })
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'No se pudo guardar.')
    }
  }

  async function runPreview() {
    setError(null)
    if (!datasetId) {
      setError('Selecciona un dataset.')
      return
    }
    try {
      const result = await preview.mutateAsync({
        dataset_id: datasetId,
        type: widgetType,
        config: config(),
      })
      setPreviewResult(result)
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'No se pudo previsualizar.')
    }
  }

  async function saveWidget() {
    setError(null)
    if (!datasetId) {
      setError('Selecciona un dataset.')
      return
    }
    try {
      await addWidget.mutateAsync({
        type: widgetType,
        title: widgetTitle || TYPE_LABELS[widgetType],
        dataset_id: datasetId,
        config: config(),
      })
      pushToast({ title: 'Widget agregado', variant: 'success' })
      setWidgetTitle('')
      setPreviewResult(null)
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'No se pudo agregar el widget.')
    }
  }

  async function saveWidgetDescription() {
    if (!editingWidget) return
    setError(null)
    try {
      await updateWidget.mutateAsync({
        widgetId: editingWidget.id,
        body: { description: editingWidget.description.trim() },
      })
      pushToast({ title: 'Descripción actualizada', variant: 'success' })
      setEditingWidget(null)
    } catch (exc) {
      setError(
        exc instanceof Error ? exc.message : 'No se pudo actualizar la descripción.',
      )
    }
  }

  async function exportDashboard(format: 'csv' | 'pdf') {
    setExporting(true)
    setError(null)
    try {
      const job = await requestExport.mutateAsync({
        format,
        filters: globalFilters
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
      })
      let current: ExportJob = job
      for (let attempt = 0; attempt < 30; attempt += 1) {
        if (current.status === 'ready' || current.status === 'failed') break
        await sleep(1000)
        const response = await auth.request(`/api/v1/analytics/exports/${current.id}`)
        if (!response.ok) throw new Error('No se pudo consultar la exportación.')
        current = (await response.json()) as ExportJob
      }
      if (current.status !== 'ready') {
        throw new Error(current.error || 'La exportación no está lista todavía.')
      }
      await downloadExport(auth.request, current.id, `tablero.${format}`)
      pushToast({ title: `Exportación ${format.toUpperCase()} descargada`, variant: 'success' })
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'No se pudo exportar.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/gestion/indicadores"
          className="inline-flex items-center gap-1 text-sm text-navy-500 hover:text-navy-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Volver a indicadores
        </Link>
        <div className="flex flex-wrap gap-2">
          {canExport ? (
            <>
              <Button
                size="sm"
                variant="secondary"
                disabled={exporting}
                onClick={() => void exportDashboard('csv')}
              >
                <Download className="h-4 w-4" aria-hidden />
                CSV
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={exporting}
                onClick={() => void exportDashboard('pdf')}
              >
                <Download className="h-4 w-4" aria-hidden />
                PDF
              </Button>
            </>
          ) : null}
          {canPublish && dashboard.status !== 'archived' ? (
            <Button
              size="sm"
              onClick={() =>
                void publish.mutateAsync().then(
                  () => pushToast({ title: 'Tablero publicado', variant: 'success' }),
                  (exc: unknown) =>
                    setError(exc instanceof Error ? exc.message : 'No se pudo publicar.'),
                )
              }
              loading={publish.isPending}
            >
              <Send className="h-4 w-4" aria-hidden />
              {dashboard.status === 'published' ? 'Republicar' : 'Publicar'}
            </Button>
          ) : null}
          {canPublish && dashboard.status !== 'archived' ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                void archive.mutateAsync().then(
                  () => pushToast({ title: 'Tablero archivado', variant: 'success' }),
                  () => setError('No se pudo archivar.'),
                )
              }
            >
              Archivar
            </Button>
          ) : null}
        </div>
      </div>

      <header className="grid gap-3 rounded-xl bg-white p-5 shadow-card md:grid-cols-[1fr_180px]">
        <div className="space-y-2">
          <input
            className="w-full border-0 p-0 font-display text-2xl font-bold text-ink-900 focus:ring-0"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            readOnly={!canWrite}
            aria-label="Título del tablero"
          />
          <textarea
            className="w-full border-0 p-0 text-sm text-navy-500 focus:ring-0"
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            readOnly={!canWrite}
            aria-label="Descripción del tablero"
          />
          <p className="text-xs text-navy-400">
            /tableros/{dashboard.slug} · estado {dashboard.status} · v{dashboard.version}
          </p>
        </div>
        <div className="space-y-2">
          <select
            className="h-9 w-full rounded-md border border-navy-200 px-2 text-sm"
            value={visibility}
            disabled={!canWrite}
            onChange={(event) =>
              setVisibility(event.target.value as 'private' | 'internal' | 'public')
            }
            aria-label="Visibilidad"
          >
            <option value="private">Privado</option>
            <option value="internal">Interno</option>
            <option value="public">Público</option>
          </select>
          {canWrite ? (
            <Button
              size="sm"
              variant="secondary"
              className="w-full"
              loading={update.isPending}
              onClick={() => void saveDashboard()}
            >
              Guardar
            </Button>
          ) : null}
        </div>
      </header>

      {error ? <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">{error}</p> : null}

      <div className="flex flex-wrap items-end gap-2 rounded-xl bg-white p-4 shadow-card">
        <label className="text-sm text-navy-700">
          Filtros globales
          <input
            className="mt-1 h-9 w-72 rounded-md border border-navy-200 px-2 text-sm"
            placeholder="categoria:eq:urbano, habitantes:gte:10"
            value={globalFilters}
            onChange={(event) => setGlobalFilters(event.target.value)}
          />
        </label>
        <p className="pb-2 text-xs text-navy-400">
          Se aplican a la vista y a las exportaciones de este tablero.
        </p>
      </div>

      {data.isLoading ? <p className="text-sm text-navy-500">Calculando widgets…</p> : null}
      {data.isError ? (
        <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">
          {data.error instanceof Error ? data.error.message : 'No se pudieron calcular los widgets.'}
        </p>
      ) : null}
      {data.data ? (
        <DashboardGrid data={data.data} widgets={detail.data?.widgets} />
      ) : null}

      {canWrite ? (
        <section className="rounded-xl bg-white p-5 shadow-card">
          <h3 className="flex items-center gap-2 text-base font-bold text-navy-900">
            <Plus className="h-4 w-4 text-plaza-600" aria-hidden />
            Agregar widget
          </h3>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <label className="text-sm text-navy-700">
              Dataset
              <select
                className="mt-1 h-9 w-full rounded-md border border-navy-200 px-2 text-sm"
                value={datasetId}
                onChange={(event) => {
                  setDatasetId(event.target.value)
                  setField('')
                  setGroupBy('')
                  setColumns([])
                }}
              >
                <option value="">Selecciona…</option>
                {(catalog.data?.items ?? []).map((item) => (
                  <option key={item.dataset.id} value={item.dataset.id}>
                    {item.dataset.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm text-navy-700">
              Tipo
              <select
                className="mt-1 h-9 w-full rounded-md border border-navy-200 px-2 text-sm"
                value={widgetType}
                onChange={(event) => setWidgetType(event.target.value as WidgetType)}
              >
                {CREATABLE_TYPES.map((value) => (
                  <option key={value} value={value}>
                    {TYPE_LABELS[value]}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm text-navy-700">
              Título
              <input
                className="mt-1 h-9 w-full rounded-md border border-navy-200 px-2 text-sm"
                value={widgetTitle}
                onChange={(event) => setWidgetTitle(event.target.value)}
                placeholder="Población por categoría"
              />
            </label>
            <label className="text-sm text-navy-700">
              Agregación
              <select
                className="mt-1 h-9 w-full rounded-md border border-navy-200 px-2 text-sm"
                value={aggregation}
                onChange={(event) => setAggregation(event.target.value)}
              >
                {['count', 'count_distinct', 'sum', 'avg', 'min', 'max'].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            {aggregation !== 'count' ? (
              <label className="text-sm text-navy-700">
                Campo métrico
                <select
                  className="mt-1 h-9 w-full rounded-md border border-navy-200 px-2 text-sm"
                  value={field}
                  onChange={(event) => setField(event.target.value)}
                >
                  <option value="">Selecciona…</option>
                  {metricFields.map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            {widgetType !== 'kpi' && widgetType !== 'table' ? (
              <>
                <label className="text-sm text-navy-700">
                  Agrupar por
                  <select
                    className="mt-1 h-9 w-full rounded-md border border-navy-200 px-2 text-sm"
                    value={groupBy}
                    onChange={(event) => setGroupBy(event.target.value)}
                  >
                    <option value="">Selecciona…</option>
                    {groupable.map((item) => (
                      <option key={item.name} value={item.name}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
                {temporal.some((item) => item.name === groupBy) ? (
                  <label className="text-sm text-navy-700">
                    Bucket temporal
                    <select
                      className="mt-1 h-9 w-full rounded-md border border-navy-200 px-2 text-sm"
                      value={bucket}
                      onChange={(event) => setBucket(event.target.value)}
                    >
                      <option value="">Sin bucket</option>
                      <option value="day">Día</option>
                      <option value="week">Semana</option>
                      <option value="month">Mes</option>
                    </select>
                  </label>
                ) : null}
              </>
            ) : null}
            <label className="text-sm text-navy-700">
              Límite
              <input
                type="number"
                min={1}
                max={widgetType === 'table' ? 200 : 50}
                className="mt-1 h-9 w-full rounded-md border border-navy-200 px-2 text-sm"
                value={limit}
                onChange={(event) => setLimit(Number(event.target.value))}
              />
            </label>
            <label className="text-sm text-navy-700 xl:col-span-2">
              Filtros del widget
              <input
                className="mt-1 h-9 w-full rounded-md border border-navy-200 px-2 text-sm"
                placeholder="categoria:eq:urbano"
                value={filters}
                onChange={(event) => setFilters(event.target.value)}
              />
            </label>
          </div>
          {widgetType === 'table' ? (
            <div className="mt-3">
              <p className="text-sm text-navy-700">Columnas</p>
              <div className="mt-1 flex flex-wrap gap-2">
                {fields.map((item) => (
                  <label key={item.name} className="flex items-center gap-1 text-xs text-navy-600">
                    <input
                      type="checkbox"
                      checked={columns.includes(item.name)}
                      onChange={(event) =>
                        setColumns((current) =>
                          event.target.checked
                            ? [...current, item.name]
                            : current.filter((name) => name !== item.name),
                        )
                      }
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </div>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => void runPreview()}>
              <BarChart3 className="h-4 w-4" aria-hidden />
              Vista previa
            </Button>
            <Button size="sm" loading={addWidget.isPending} onClick={() => void saveWidget()}>
              Agregar widget
            </Button>
          </div>
          {previewResult ? (
            <div className="mt-4 rounded-lg border border-navy-100 p-4">
              <WidgetRenderer result={previewResult} compact />
            </div>
          ) : null}
        </section>
      ) : null}

      {canWrite && (detail.data?.widgets ?? []).length > 0 ? (
        <section className="rounded-xl bg-white p-5 shadow-card">
          <h3 className="text-base font-bold text-navy-900">Widgets</h3>
          <ul className="mt-2 divide-y divide-navy-50">
            {(detail.data?.widgets ?? []).map((widget) => (
              <li key={widget.id} className="py-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-navy-800">{widget.title}</p>
                    <p className="text-[11px] text-navy-400">
                      {widget.type === 'map'
                        ? `Mapa temático · vista fija · grilla ${
                            widget.config.view?.grid_m ?? 500
                          } m`
                        : `${widget.type} · ${widget.config.aggregation ?? 'count'} · ${
                            widget.config.group_by ?? 'sin agrupación'
                          }`}
                    </p>
                    {widget.type === 'map' && widget.description ? (
                      <p className="mt-1 max-w-3xl whitespace-pre-line text-xs text-navy-500">
                        {widget.description}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {widget.type === 'map' ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setEditingWidget({
                            id: widget.id,
                            description: widget.description ?? '',
                          })
                        }
                        aria-label={`Editar descripción de ${widget.title}`}
                      >
                        Editar descripción
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void deleteWidget.mutateAsync(widget.id)}
                      aria-label={`Eliminar ${widget.title}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </Button>
                  </div>
                </div>
                {editingWidget?.id === widget.id ? (
                  <div className="mt-2 space-y-2 border border-navy-100 bg-navy-50/40 p-3">
                    <label className="block text-[11px] font-semibold text-navy-600">
                      Descripción de {widget.title}
                      <textarea
                        aria-label={`Descripción de ${widget.title}`}
                        className="mt-1 min-h-[72px] w-full resize-y rounded-md border border-navy-200 bg-white px-2 py-1.5 text-sm text-navy-800"
                        maxLength={1000}
                        rows={3}
                        value={editingWidget.description}
                        onChange={(event) =>
                          setEditingWidget((current) =>
                            current
                              ? { ...current, description: event.target.value }
                              : current,
                          )
                        }
                        placeholder="Explica el fenómeno o dinámica que representa el mapa."
                      />
                    </label>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        loading={updateWidget.isPending}
                        onClick={() => void saveWidgetDescription()}
                      >
                        Guardar descripción
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingWidget(null)}
                      >
                        Cancelar
                      </Button>
                      <span className="ml-auto text-[10px] text-navy-400">
                        {editingWidget.description.length}/1000
                      </span>
                    </div>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {dashboard.status === 'published' && dashboard.visibility === 'public' ? (
        <p className="text-sm text-navy-500">
          Enlace público: <code>/tableros/{dashboard.slug}</code>
        </p>
      ) : null}
    </div>
  )
}
