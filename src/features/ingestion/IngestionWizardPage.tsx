import { useEffect, useMemo, useState, type DragEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileUp,
  Loader2,
  RotateCcw,
  UploadCloud,
  XCircle,
} from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { useDataset } from '@/features/catalog/api'
import {
  downloadErrors,
  useCancelJob,
  useCreateAndUpload,
  useJob,
  useSaveMapping,
  useStageJob,
  type IngestionJob,
} from './api'
import { Button } from '@/shared/ui/Button'
import { useToast } from '@/shared/ui/toast-context'

const selectClass =
  'h-9 w-full rounded-md border border-navy-200 bg-white px-2 text-sm text-navy-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-100'

interface MappingField {
  source: string | null
  constant: string | null
  ignore: boolean
}

interface MappingState {
  fields: Record<string, MappingField>
  geometry: string | null
  sheet: string | null
}

function toMapping(job: IngestionJob, fields: string[]): MappingState {
  const stored = (job.mapping ?? {}) as {
    fields?: Record<string, Partial<MappingField>>
    geometry?: string | null
    sheet?: string | null
  }
  const result: MappingState = { fields: {}, geometry: stored.geometry ?? null, sheet: stored.sheet ?? null }
  for (const name of fields) {
    const entry = stored.fields?.[name] ?? {}
    result.fields[name] = {
      source: entry.source ?? null,
      constant: entry.constant ?? null,
      ignore: Boolean(entry.ignore),
    }
  }
  return result
}

function statusStep(job: IngestionJob | null): number {
  if (!job) return 0
  if (['queued', 'running'].includes(job.status)) return 0
  if (job.status === 'cancelled') return 0
  if (['parsed', 'awaiting_mapping', 'failed'].includes(job.status)) return 1
  if (job.status === 'validated') return 2
  if (job.status === 'staged') return 3
  return 0
}

const STEPS = ['Carga', 'Mapeo', 'Validación', 'Confirmación']

export function IngestionWizardPage() {
  const { datasetId } = useParams<{ datasetId: string }>()
  const auth = useAuth()
  const detail = useDataset(datasetId)
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const jobId = params.get('job')
  const jobQuery = useJob(datasetId, jobId)
  const createJob = useCreateAndUpload(datasetId)
  const saveMapping = useSaveMapping(datasetId)
  const stageJob = useStageJob(datasetId)
  const cancelJob = useCancelJob(datasetId)
  const { pushToast } = useToast()

  const [mapping, setMapping] = useState<MappingState>({ fields: {}, geometry: null, sheet: null })
  const [mappingError, setMappingError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editingMapping, setEditingMapping] = useState(false)

  const job = jobQuery.data ?? null
  const columns = (job?.columns ?? []) as { name: string; sample_type?: string }[]
  const stats = (job?.stats ?? {}) as Record<string, number | boolean | string>
  const step = statusStep(job)
  const fields = useMemo(() => detail.data?.fields ?? [], [detail.data?.fields])
  const published = detail.data?.published

  useEffect(() => {
    if (!job) return
    setMapping(toMapping(job, fields.map((field) => field.name)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.id, job?.mapping, fields])

  if (detail.isLoading) return <p className="text-sm text-navy-500">Cargando dataset…</p>
  if (detail.error || !detail.data) {
    return (
      <div className="rounded-xl bg-white p-6 text-sm text-red-700 shadow-card">
        {detail.error instanceof Error ? detail.error.message : 'Dataset no encontrado.'}
      </div>
    )
  }
  if (!published) {
    return (
      <div className="rounded-xl bg-white p-6 text-sm text-navy-600 shadow-card">
        Publica el esquema del dataset antes de cargar datos.
      </div>
    )
  }

  const dataset = detail.data.dataset

  async function upload(file: File) {
    setError(null)
    try {
      const created = await createJob.mutateAsync(file)
      setParams({ job: created.id }, { replace: true })
      pushToast({ title: 'Archivo parseado', variant: 'success' })
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'No se pudo cargar el archivo.')
    }
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) void upload(file)
  }

  async function submitMapping() {
    if (!job) return
    setMappingError(null)
    for (const field of fields) {
      if (field.type === 'geo') continue
      const entry = mapping.fields[field.name]
      if (field.required && (!entry || entry.ignore || (!entry.source && !entry.constant))) {
        setMappingError(`El campo requerido '${field.label}' no tiene origen.`)
        return
      }
    }
    try {
      await saveMapping.mutateAsync({
        jobId: job.id,
        mapping: mapping as unknown as Record<string, unknown>,
      })
      setEditingMapping(false)
      pushToast({ title: 'Mapeo validado', variant: 'success' })
    } catch (exc) {
      setMappingError(exc instanceof Error ? exc.message : 'No se pudo validar el mapeo.')
    }
  }

  async function confirmStage() {
    if (!job) return
    try {
      await stageJob.mutateAsync(job.id)
      pushToast({ title: 'Staging creado', variant: 'success' })
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'No se pudo confirmar.')
    }
  }

  async function cancel() {
    if (!job) return
    try {
      await cancelJob.mutateAsync(job.id)
      setParams({}, { replace: true })
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'No se pudo cancelar.')
    }
  }

  return (
    <div className="space-y-6">
      <Link
        to={`/gestion/catalogo/${dataset.id}`}
        className="inline-flex items-center gap-1 text-sm text-navy-500 hover:text-navy-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Volver al dataset
      </Link>

      <header>
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">{dataset.slug}</p>
        <h2 className="font-display text-2xl font-bold text-ink-900">Ingesta de archivos</h2>
        <p className="mt-1 text-sm text-navy-500">
          Carga, mapea y valida antes de crear un changeset en staging. Nada se publica aquí.
        </p>
      </header>

      <ol className="grid gap-2 sm:grid-cols-4">
        {STEPS.map((label, index) => (
          <li
            key={label}
            className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
              index === step
                ? 'border-success bg-success/10 text-success'
                : index < step
                  ? 'border-success bg-white text-success'
                  : 'border-navy-100 bg-white text-navy-400'
            }`}
          >
            <span className="mr-2 text-xs">{index + 1}</span>
            {label}
          </li>
        ))}
      </ol>

      {error ? <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">{error}</p> : null}

      {job && job.status === 'running' ? (
        <section className="rounded-xl bg-white p-8 text-center shadow-card">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-plaza-600" aria-hidden />
          <p className="mt-3 text-sm text-navy-600">Procesando archivo…</p>
        </section>
      ) : null}

      {job && job.status === 'queued' ? (
        <section className="rounded-xl bg-white p-6 shadow-card">
          <h3 className="text-base font-bold text-amber-800">Subida pendiente</h3>
          <p className="mt-2 text-sm text-navy-600">
            El archivo aún no se ha subido o la confirmación no se completó. Vuelve a subirlo o
            cancela este job.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => void cancel()}>
              Cancelar job
            </Button>
          </div>
        </section>
      ) : null}

      {step === 0 && (!job || job.status === 'cancelled' || job.status === 'queued') ? (
        <section className="rounded-xl bg-white p-6 shadow-card">
          <h3 className="mb-2 text-base font-bold text-navy-900">1. Subir archivo</h3>
          <p className="mb-4 text-sm text-navy-500">
            CSV, XLSX, GeoJSON, Shapefile ZIP, KML/KMZ o GeoPackage. Límites: CSV/GeoJSON/Shapefile/GPKG
            500 MB, XLSX 50 MB, KML 100 MB.
          </p>
          {job?.status === 'cancelled' ? (
            <p className="mb-4 rounded-md bg-amber-50 p-3 text-sm text-amber-800">
              El job anterior fue cancelado. Sube un archivo nuevo.
            </p>
          ) : null}
          {job?.status === 'queued' ? (
            <p className="mb-4 rounded-md bg-amber-50 p-3 text-sm text-amber-800">
              La subida anterior no se completó. Vuelve a elegir el archivo para reintentarla.
            </p>
          ) : null}
          <label
            onDragOver={(event) => {
              event.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-10 text-center ${
              dragging ? 'border-success bg-success/10' : 'border-navy-200 bg-navy-50'
            }`}
          >
            <UploadCloud className="h-8 w-8 text-gold" aria-hidden />
            <span className="text-sm font-semibold text-navy-700">
              Arrastra el archivo o haz clic para elegir
            </span>
            <span className="text-xs text-navy-400">El processamiento es asíncrono</span>
            <input
              type="file"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void upload(file)
              }}
            />
          </label>
          {createJob.isPending ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-navy-500">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Subiendo y analizando…
            </p>
          ) : null}
        </section>
      ) : null}

      {job?.status === 'failed' ? (
        <section className="rounded-xl bg-white p-6 shadow-card">
          <h3 className="flex items-center gap-2 text-base font-bold text-red-700">
            <XCircle className="h-4 w-4" aria-hidden />
            No se pudo procesar el archivo
          </h3>
          <p className="mt-2 text-sm text-navy-600">{job.error ?? 'Error desconocido.'}</p>
          <div className="mt-4 flex gap-2">
            <Button variant="secondary" onClick={() => setParams({}, { replace: true })}>
              <RotateCcw className="h-4 w-4" aria-hidden />
              Empezar de nuevo
            </Button>
            <Button variant="ghost" onClick={() => void cancel()}>
              Cancelar job
            </Button>
          </div>
        </section>
      ) : null}

      {job && (job.status === 'awaiting_mapping' || (job.status === 'validated' && editingMapping)) ? (
        <>
          <section className="rounded-xl bg-white p-6 shadow-card">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-navy-900">2. Mapeo de columnas</h3>
                <p className="text-sm text-navy-500">
                  {job.filename} · {String(stats.total_rows ?? 0)} filas detectadas
                </p>
              </div>
              <FileUp className="h-5 w-5 text-navy-300" aria-hidden />
            </div>
            {fields.some((field) => field.type === 'geo') ? (
              <div className="mb-4 rounded-md bg-navy-50 p-3 text-sm">
                <label className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-navy-700">Columna de geometría (WKT/GeoJSON)</span>
                  <select
                    className={selectClass}
                    value={mapping.geometry ?? ''}
                    onChange={(event) =>
                      setMapping((current) => ({ ...current, geometry: event.target.value || null }))
                    }
                  >
                    <option value="">Usar geometría del archivo (si existe)</option>
                    {columns.map((column) => (
                      <option key={column.name} value={column.name}>
                        {column.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            ) : null}
            <div className="space-y-2">
              {fields.map((field) => {
                const entry = mapping.fields[field.name] ?? {
                  source: null,
                  constant: null,
                  ignore: false,
                }
                return (
                  <div
                    key={field.name}
                    className="grid items-center gap-2 rounded-md border border-navy-100 p-2 md:grid-cols-[1fr_1fr_1fr_auto]"
                  >
                    <div>
                      <span className="block text-sm font-semibold text-navy-800">
                        {field.label}
                        {field.required ? <span className="ml-1 text-red-600">*</span> : null}
                      </span>
                      <span className="font-mono text-[11px] text-navy-400">
                        {field.name} · {field.type}
                      </span>
                    </div>
                    {field.type === 'geo' ? (
                      <span className="text-xs text-navy-500 md:col-span-2">
                        La geometría se toma de la columna o del archivo. Dimensión del esquema:{' '}
                        {field.dimension === '3d' ? '3D' : '2D'}.
                      </span>
                    ) : (
                      <>
                        <select
                          className={selectClass}
                          value={entry.source ?? ''}
                          disabled={entry.ignore}
                          onChange={(event) =>
                            setMapping((current) => ({
                              ...current,
                              fields: {
                                ...current.fields,
                                [field.name]: {
                                  ...entry,
                                  source: event.target.value || null,
                                },
                              },
                            }))
                          }
                        >
                          <option value="">Sin origen</option>
                          {columns.map((column) => (
                            <option key={column.name} value={column.name}>
                              {column.name} ({column.sample_type})
                            </option>
                          ))}
                        </select>
                        <input
                          className={selectClass}
                          placeholder="Constante (opcional)"
                          value={entry.constant ?? ''}
                          disabled={entry.ignore || Boolean(entry.source)}
                          onChange={(event) =>
                            setMapping((current) => ({
                              ...current,
                              fields: {
                                ...current.fields,
                                [field.name]: {
                                  ...entry,
                                  constant: event.target.value || null,
                                },
                              },
                            }))
                          }
                        />
                      </>
                    )}
                    <label className="flex items-center gap-1 text-xs text-navy-500">
                      <input
                        type="checkbox"
                        checked={entry.ignore}
                        disabled={field.type === 'geo'}
                        onChange={(event) =>
                          setMapping((current) => ({
                            ...current,
                            fields: {
                              ...current.fields,
                              [field.name]: {
                                ...entry,
                                ignore: event.target.checked,
                              },
                            },
                          }))
                        }
                      />
                      Ignorar
                    </label>
                  </div>
                )
              })}
            </div>
            {mappingError ? (
              <p className="mt-3 border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">{mappingError}</p>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button onClick={() => void submitMapping()} loading={saveMapping.isPending}>
                Validar mapeo
              </Button>
              <Button variant="ghost" onClick={() => void cancel()}>
                Cancelar job
              </Button>
            </div>
          </section>
        </>
      ) : null}

      {job?.status === 'validated' ? (
        <>
          <section className="grid gap-3 sm:grid-cols-4">
            {[
              ['Total', stats.total],
              ['Válidas', stats.valid],
              ['Con errores', stats.invalid],
              ['Omitidas', stats.skipped],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-xl bg-white p-4 text-center shadow-card">
                <p className="text-xs uppercase tracking-wide text-navy-400">{String(label)}</p>
                <p className="mt-1 font-display text-2xl font-bold text-ink-900">{String(value ?? 0)}</p>
              </div>
            ))}
          </section>

          <section className="rounded-xl bg-white p-5 shadow-card">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-navy-900">3. Validación y vista previa</h3>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void downloadErrors(auth.request, job.id)}
                  disabled={Number(stats.invalid ?? 0) === 0}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden />
                  Descargar errores
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setEditingMapping(true)}>
                  Volver a mapeo
                </Button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-navy-100 text-xs uppercase text-navy-400">
                  <tr>
                    <th className="py-2">Fila</th>
                    <th className="py-2">Estado</th>
                    <th className="py-2">Datos</th>
                    <th className="py-2">Errores</th>
                  </tr>
                </thead>
                <tbody>
                  {(job.preview ?? []).map((row, index) => {
                    const record = row as {
                      row_number?: number
                      status?: string
                      attributes?: Record<string, unknown>
                      errors?: { field: string; message: string }[]
                    }
                    return (
                      <tr key={index} className="border-b border-navy-50 last:border-0">
                        <td className="py-2 font-mono text-xs">{record.row_number ?? index + 1}</td>
                        <td className="py-2">
                          {record.status === 'valid' ? (
                            <CheckCircle2 className="h-4 w-4 text-plaza-600" aria-hidden />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-600" aria-hidden />
                          )}
                        </td>
                        <td className="py-2 text-xs text-navy-600">
                          {JSON.stringify(record.attributes ?? {}).slice(0, 120)}
                        </td>
                        <td className="py-2 text-xs text-red-700">
                          {(record.errors ?? []).map((item) => item.message).join(' · ') || '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex gap-2">
              <Button onClick={() => void confirmStage()} loading={stageJob.isPending}>
                Confirmar staging
              </Button>
              <Button variant="ghost" onClick={() => void cancel()}>
                Cancelar job
              </Button>
            </div>
            <p className="mt-3 text-xs text-navy-400">
              Se creará un changeset en borrador. La revisión y publicación se hacen en
              Gobernanza.
            </p>
          </section>
        </>
      ) : null}

      {job?.status === 'staged' ? (
        <section className="rounded-xl bg-white p-8 text-center shadow-card">
          <CheckCircle2 className="mx-auto h-10 w-10 text-plaza-600" aria-hidden />
          <h3 className="mt-3 text-xl font-bold text-navy-900">Staging creado</h3>
          <p className="mt-2 text-sm text-navy-500">
            El changeset quedó en borrador. Nada se publicó todavía.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {job.changeset_id ? (
              <Button onClick={() => navigate(`/gestion/gobernanza/${job.changeset_id}`)}>
                Revisar changeset
              </Button>
            ) : null}
            <Button variant="secondary" onClick={() => navigate(`/gestion/catalogo/${dataset.id}`)}>
              Volver al dataset
            </Button>
            <Button variant="ghost" onClick={() => setParams({}, { replace: true })}>
              Cargar otro archivo
            </Button>
          </div>
        </section>
      ) : null}
    </div>
  )
}
