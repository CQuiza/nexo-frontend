import { useState, type FormEvent } from 'react'
import {
  Cable,
  CheckCircle2,
  Clock,
  History,
  Pencil,
  Play,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { useCatalog } from '@/features/catalog/api'
import {
  useConnectorRuns,
  useConnectors,
  useCreateConnector,
  useDeleteConnector,
  useRunConnector,
  useTestConnectorPayload,
  useTestSavedConnector,
  useUpdateConnector,
  type Connector,
  type ConnectorRun,
  type ConnectorTest,
} from './api'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { DynamicTable, type DynamicColumn } from '@/shared/tables/DynamicTable'
import { useToast } from '@/shared/ui/toast-context'

const TYPES = [
  ['url', 'Archivo por URL'],
  ['ckan', 'CKAN'],
  ['socrata', 'Socrata'],
  ['sql', 'SQL externo'],
  ['rest', 'API REST'],
] as const

const selectClass =
  'h-10 w-full rounded-md border border-navy-200 bg-white px-3 text-sm text-navy-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-100'

const TIMEZONES = ['UTC', 'America/Bogota', 'America/Mexico_City', 'America/Lima', 'America/Santiago']

interface FormState {
  name: string
  datasetId: string
  type: string
  config: Record<string, string>
  secrets: Record<string, string>
  schedule: string
  timezone: string
  enabled: boolean
  fullRefresh: boolean
  incrementalField: string
  maxFailures: number
}

const DEFAULT_CONFIG: Record<string, Record<string, string>> = {
  url: { url: '', format: '', auth_type: 'none' },
  ckan: { base_url: '', dataset_id: '', resource_id: '' },
  socrata: { base_url: '', dataset_id: '' },
  rest: { url: '', records_path: '', auth_type: 'bearer', pagination_type: 'none' },
  sql: {
    driver: 'postgresql',
    host: '',
    port: '5432',
    database: '',
    user: '',
    table: '',
    query: '',
  },
}

function emptyForm(datasetId = ''): FormState {
  return {
    name: '',
    datasetId,
    type: 'rest',
    config: { ...DEFAULT_CONFIG.rest },
    secrets: {},
    schedule: '0 3 * * *',
    timezone: 'UTC',
    enabled: true,
    fullRefresh: true,
    incrementalField: '',
    maxFailures: 3,
  }
}

function buildConfig(form: FormState): Record<string, unknown> {
  const config: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(form.config)) {
    if (value === '') continue
    if (key === 'pagination_type') {
      config.pagination = { type: value }
      continue
    }
    if ((key === 'port' || key === 'timeout') && value) {
      config[key] = Number(value)
      continue
    }
    config[key] = value
  }
  return config
}

function formFromConnector(connector: Connector): FormState {
  const config: Record<string, string> = {}
  for (const [key, value] of Object.entries(connector.config)) {
    if (key === 'pagination' && typeof value === 'object' && value !== null) {
      config.pagination_type = String((value as Record<string, unknown>).type ?? 'none')
    } else if (typeof value === 'object') {
      config[key] = JSON.stringify(value)
    } else {
      config[key] = String(value ?? '')
    }
  }
  return {
    name: connector.name,
    datasetId: connector.dataset_id,
    type: connector.type,
    config: { ...DEFAULT_CONFIG[connector.type], ...config },
    secrets: {},
    schedule: connector.schedule_cron,
    timezone: connector.timezone,
    enabled: connector.enabled,
    fullRefresh: connector.full_refresh,
    incrementalField: connector.incremental_field ?? '',
    maxFailures: connector.max_failures,
  }
}

const runStatus = (run: ConnectorRun | null | undefined) => {
  if (!run) return <span className="text-xs text-navy-400">Sin ejecuciones</span>
  if (run.status === 'success') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-900">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> éxito
      </span>
    )
  }
  if (run.status === 'failed') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
        <XCircle className="h-3.5 w-3.5" aria-hidden /> fallo
      </span>
    )
  }
  return <span className="text-xs font-semibold text-amber-700">{run.status}</span>
}

export function ConnectorsPage() {
  const auth = useAuth()
  const connectors = useConnectors()
  const catalog = useCatalog({ status: 'active' })
  const create = useCreateConnector()
  const update = useUpdateConnector()
  const remove = useDeleteConnector()
  const run = useRunConnector()
  const testPayload = useTestConnectorPayload()
  const testSaved = useTestSavedConnector()
  const { pushToast } = useToast()

  const [form, setForm] = useState<FormState | null>(null)
  const [editing, setEditing] = useState<Connector | null>(null)
  const [testResult, setTestResult] = useState<ConnectorTest | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [runsFor, setRunsFor] = useState<Connector | null>(null)
  const runs = useConnectorRuns(runsFor?.id ?? null)

  const canManage = auth.hasPermission('connector:manage')
  const datasets = catalog.data?.items ?? []

  const columns: DynamicColumn<Connector>[] = [
      {
        key: 'name',
        header: 'Conector',
        render: (connector) => (
          <div>
            <span className="block text-sm font-semibold text-navy-900">{connector.name}</span>
            <span className="font-mono text-[11px] text-navy-400">{connector.type}</span>
          </div>
        ),
      },
      {
        key: 'schedule',
        header: 'Programación',
        render: (connector) => (
          <div className="text-xs text-navy-600">
            <span className="block font-mono">{connector.schedule_cron || 'manual'}</span>
            <span className="text-navy-400">{connector.timezone}</span>
          </div>
        ),
      },
      {
        key: 'last_run',
        header: 'Última ejecución',
        render: (connector) => (
          <div>
            {runStatus(connector.last_run)}
            <span className="block text-[11px] text-navy-400">
              {connector.last_run?.finished_at
                ? new Date(connector.last_run.finished_at).toLocaleString('es-MX')
                : '—'}
            </span>
          </div>
        ),
      },
      {
        key: 'enabled',
        header: 'Estado',
        render: (connector) => (
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              connector.enabled ? 'bg-success/10 text-success' : 'bg-navy-100 text-navy-500'
            }`}
          >
            {connector.enabled ? 'activo' : 'deshabilitado'}
          </span>
        ),
      },
      {
        key: 'actions',
        header: '',
        className: 'text-right',
        render: (connector) => (
          <div className="flex flex-wrap justify-end gap-1">
            <Button size="sm" variant="ghost" onClick={() => setRunsFor(connector)}>
              <History className="h-3.5 w-3.5" aria-hidden />
            </Button>
            {canManage ? (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditing(connector)
                    setForm(formFromConnector(connector))
                    setTestResult(null)
                    setError(null)
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void execute(connector)}
                  disabled={run.isPending}
                >
                  <Play className="h-3.5 w-3.5" aria-hidden />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void toggle(connector)}
                >
                  {connector.enabled ? 'Pausar' : 'Activar'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void destroy(connector)}
                  aria-label="Eliminar"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </Button>
              </>
            ) : null}
          </div>
        ),
      },
  ]

  async function execute(connector: Connector) {
    try {
      const result = await run.mutateAsync(connector.id)
      pushToast({
        title:
          result.status === 'success'
            ? 'Ejecución completada'
            : result.status === 'failed'
              ? 'La ejecución falló'
              : 'Ejecución encolada',
        description: result.error ?? undefined,
        variant: result.status === 'failed' ? 'error' : 'success',
      })
    } catch (exc) {
      pushToast({
        title: exc instanceof Error ? exc.message : 'No se pudo ejecutar.',
        variant: 'error',
      })
    }
  }

  async function toggle(connector: Connector) {
    try {
      await update.mutateAsync({ id: connector.id, body: { enabled: !connector.enabled } })
    } catch (exc) {
      pushToast({
        title: exc instanceof Error ? exc.message : 'No se pudo actualizar.',
        variant: 'error',
      })
    }
  }

  async function destroy(connector: Connector) {
    if (!window.confirm(`¿Eliminar el conector ${connector.name}?`)) return
    try {
      await remove.mutateAsync(connector.id)
      pushToast({ title: 'Conector eliminado', variant: 'success' })
    } catch (exc) {
      pushToast({
        title: exc instanceof Error ? exc.message : 'No se pudo eliminar.',
        variant: 'error',
      })
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!form) return
    setError(null)
    const config = buildConfig(form)
    const secrets = Object.fromEntries(
      Object.entries(form.secrets).filter(([, value]) => value !== ''),
    )
    const body: Record<string, unknown> = {
      name: form.name,
      dataset_id: form.datasetId,
      type: form.type,
      config,
      schedule_cron: form.schedule,
      timezone: form.timezone,
      enabled: form.enabled,
      full_refresh: form.fullRefresh,
      incremental_field: form.incrementalField || null,
      max_failures: form.maxFailures,
    }
    try {
      if (editing) {
        if (Object.keys(secrets).length) body.secrets = secrets
        await update.mutateAsync({ id: editing.id, body })
        pushToast({ title: 'Conector actualizado', variant: 'success' })
      } else {
        body.secrets = secrets
        await create.mutateAsync(body)
        pushToast({ title: 'Conector creado', variant: 'success' })
      }
      setForm(null)
      setEditing(null)
      setTestResult(null)
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'No se pudo guardar.')
    }
  }

  async function test() {
    if (!form) return
    setError(null)
    const secrets = Object.fromEntries(
      Object.entries(form.secrets).filter(([, value]) => value !== ''),
    )
    try {
      if (editing && Object.keys(secrets).length === 0) {
        setTestResult(await testSaved.mutateAsync(editing.id))
      } else {
        setTestResult(
          await testPayload.mutateAsync({
            type: form.type,
            config: buildConfig(form),
            secrets,
          }),
        )
      }
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'La conexión falló.')
    }
  }

  function updateConfig(key: string, value: string) {
    setForm((current) =>
      current ? { ...current, config: { ...current.config, [key]: value } } : current,
    )
  }

  function updateSecret(key: string, value: string) {
    setForm((current) =>
      current ? { ...current, secrets: { ...current.secrets, [key]: value } } : current,
    )
  }

  const config = form?.config ?? {}

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">Ajustes</p>
          <h2 className="font-display text-2xl font-bold text-ink-900">Conectores remotos</h2>
          <p className="mt-1 text-sm text-navy-500">
            Sincroniza datasets desde archivos, portales o APIs. Las credenciales se cifran y nunca
            se devuelven.
          </p>
        </div>
        {canManage ? (
          <Button
            onClick={() => {
              setEditing(null)
              setForm(emptyForm(datasets[0]?.dataset.id))
              setTestResult(null)
              setError(null)
            }}
          >
            <Plus className="h-4 w-4" aria-hidden />
            Nuevo conector
          </Button>
        ) : null}
      </header>

      {connectors.isLoading ? <p className="text-sm text-navy-500">Cargando conectores…</p> : null}
      {connectors.error ? (
        <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">
          {connectors.error instanceof Error ? connectors.error.message : 'Error.'}
        </p>
      ) : null}

      <section className="rounded-xl bg-white p-5 shadow-card">
        <DynamicTable
          columns={columns}
          rows={connectors.data ?? []}
          rowKey={(connector) => connector.id}
          empty="Sin conectores. Crea el primero."
        />
      </section>

      {form ? (
        <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-navy-900/50 p-4">
          <form
            className="my-8 w-full max-w-3xl space-y-4 rounded-xl bg-white p-6 shadow-xl"
            onSubmit={submit}
          >
            <div className="flex items-start justify-between">
              <h3 className="text-lg font-bold text-navy-900">
                {editing ? `Editar ${editing.name}` : 'Nuevo conector'}
              </h3>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setForm(null)
                  setEditing(null)
                  setTestResult(null)
                }}
              >
                Cerrar
              </Button>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <Input
                label="Nombre"
                value={form.name}
                onChange={(event) =>
                  setForm((current) => (current ? { ...current, name: event.target.value } : current))
                }
                required
              />
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-navy-700">Dataset destino</span>
                <select
                  className={selectClass}
                  value={form.datasetId}
                  onChange={(event) =>
                    setForm((current) =>
                      current ? { ...current, datasetId: event.target.value } : current,
                    )
                  }
                  required
                >
                  <option value="">Selecciona…</option>
                  {datasets.map((item) => (
                    <option key={item.dataset.id} value={item.dataset.id}>
                      {item.dataset.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-navy-700">Tipo</span>
                <select
                  className={selectClass}
                  value={form.type}
                  onChange={(event) =>
                    setForm((current) =>
                      current
                        ? {
                            ...current,
                            type: event.target.value,
                            config: { ...DEFAULT_CONFIG[event.target.value] },
                          }
                        : current,
                    )
                  }
                  disabled={Boolean(editing)}
                >
                  {TYPES.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <Input
                label="Cron"
                value={form.schedule}
                onChange={(event) =>
                  setForm((current) =>
                    current ? { ...current, schedule: event.target.value } : current,
                  )
                }
                hint="Vacío = solo manual."
              />
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-navy-700">Zona horaria</span>
                <select
                  className={selectClass}
                  value={form.timezone}
                  onChange={(event) =>
                    setForm((current) =>
                      current ? { ...current, timezone: event.target.value } : current,
                    )
                  }
                >
                  {TIMEZONES.map((zone) => (
                    <option key={zone} value={zone}>
                      {zone}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-end gap-2 pb-2 text-sm text-navy-700">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(event) =>
                    setForm((current) =>
                      current ? { ...current, enabled: event.target.checked } : current,
                    )
                  }
                />
                Habilitado
              </label>
            </div>

            <div className="grid gap-3 rounded-lg bg-navy-50 p-4 md:grid-cols-2">
              <h4 className="md:col-span-2 text-sm font-bold text-navy-900">
                Configuración del origen
              </h4>
              {form.type === 'url' ? (
                <>
                  <Input
                    label="URL"
                    value={config.url ?? ''}
                    onChange={(event) => updateConfig('url', event.target.value)}
                    placeholder="https://datos.gob/archivo.csv"
                    required
                  />
                  <Input
                    label="Formato (opcional)"
                    value={config.format ?? ''}
                    onChange={(event) => updateConfig('format', event.target.value)}
                    placeholder="csv"
                  />
                  <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-navy-700">Autenticación</span>
                    <select
                      className={selectClass}
                      value={config.auth_type ?? 'none'}
                      onChange={(event) => updateConfig('auth_type', event.target.value)}
                    >
                      <option value="none">Ninguna</option>
                      <option value="bearer">Bearer</option>
                    </select>
                  </label>
                  {config.auth_type === 'bearer' ? (
                    <Input
                      label="Token"
                      type="password"
                      value={form.secrets.token ?? ''}
                      onChange={(event) => updateSecret('token', event.target.value)}
                      hint={editing ? 'Déjalo vacío para conservar el actual.' : ''}
                    />
                  ) : null}
                </>
              ) : null}
              {form.type === 'ckan' ? (
                <>
                  <Input
                    label="URL base CKAN"
                    value={config.base_url ?? ''}
                    onChange={(event) => updateConfig('base_url', event.target.value)}
                    placeholder="https://datos.gob"
                    required
                  />
                  <Input
                    label="Dataset o paquete"
                    value={config.dataset_id ?? ''}
                    onChange={(event) => updateConfig('dataset_id', event.target.value)}
                  />
                  <Input
                    label="Resource ID (opcional)"
                    value={config.resource_id ?? ''}
                    onChange={(event) => updateConfig('resource_id', event.target.value)}
                  />
                  <Input
                    label="API key"
                    type="password"
                    value={form.secrets.api_key ?? ''}
                    onChange={(event) => updateSecret('api_key', event.target.value)}
                  />
                </>
              ) : null}
              {form.type === 'socrata' ? (
                <>
                  <Input
                    label="URL base Socrata"
                    value={config.base_url ?? ''}
                    onChange={(event) => updateConfig('base_url', event.target.value)}
                    placeholder="https://www.datos.gov.co"
                    required
                  />
                  <Input
                    label="Dataset ID"
                    value={config.dataset_id ?? ''}
                    onChange={(event) => updateConfig('dataset_id', event.target.value)}
                  />
                  <Input
                    label="App token"
                    type="password"
                    value={form.secrets.app_token ?? ''}
                    onChange={(event) => updateSecret('app_token', event.target.value)}
                  />
                </>
              ) : null}
              {form.type === 'rest' ? (
                <>
                  <Input
                    label="URL"
                    value={config.url ?? ''}
                    onChange={(event) => updateConfig('url', event.target.value)}
                    placeholder="https://api.example.com/items"
                    required
                  />
                  <Input
                    label="Ruta de registros"
                    value={config.records_path ?? ''}
                    onChange={(event) => updateConfig('records_path', event.target.value)}
                    placeholder="data.items"
                  />
                  <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-navy-700">Autenticación</span>
                    <select
                      className={selectClass}
                      value={config.auth_type ?? 'bearer'}
                      onChange={(event) => updateConfig('auth_type', event.target.value)}
                    >
                      <option value="none">Ninguna</option>
                      <option value="bearer">Bearer</option>
                      <option value="basic">Basic</option>
                      <option value="api_key">API key</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-navy-700">Paginación</span>
                    <select
                      className={selectClass}
                      value={config.pagination_type ?? 'none'}
                      onChange={(event) => updateConfig('pagination_type', event.target.value)}
                    >
                      <option value="none">Sin paginación</option>
                      <option value="page">Página</option>
                      <option value="offset">Offset</option>
                    </select>
                  </label>
                  {config.auth_type === 'bearer' || config.auth_type === 'api_key' ? (
                    <Input
                      label={config.auth_type === 'api_key' ? 'API key' : 'Token'}
                      type="password"
                      value={form.secrets.token ?? form.secrets.api_key ?? ''}
                      onChange={(event) =>
                        updateSecret(
                          config.auth_type === 'api_key' ? 'api_key' : 'token',
                          event.target.value,
                        )
                      }
                    />
                  ) : null}
                  {config.auth_type === 'basic' ? (
                    <>
                      <Input
                        label="Usuario"
                        value={form.secrets.username ?? ''}
                        onChange={(event) => updateSecret('username', event.target.value)}
                      />
                      <Input
                        label="Contraseña"
                        type="password"
                        value={form.secrets.password ?? ''}
                        onChange={(event) => updateSecret('password', event.target.value)}
                      />
                    </>
                  ) : null}
                </>
              ) : null}
              {form.type === 'sql' ? (
                <>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-navy-700">Driver</span>
                    <select
                      className={selectClass}
                      value={config.driver ?? 'postgresql'}
                      onChange={(event) => updateConfig('driver', event.target.value)}
                    >
                      <option value="postgresql">PostgreSQL</option>
                      <option value="mysql">MySQL/MariaDB</option>
                    </select>
                  </label>
                  <Input
                    label="Host"
                    value={config.host ?? ''}
                    onChange={(event) => updateConfig('host', event.target.value)}
                    required
                  />
                  <Input
                    label="Puerto"
                    value={config.port ?? ''}
                    onChange={(event) => updateConfig('port', event.target.value)}
                  />
                  <Input
                    label="Base de datos"
                    value={config.database ?? ''}
                    onChange={(event) => updateConfig('database', event.target.value)}
                    required
                  />
                  <Input
                    label="Usuario"
                    value={config.user ?? ''}
                    onChange={(event) => updateConfig('user', event.target.value)}
                    required
                  />
                  <Input
                    label="Contraseña"
                    type="password"
                    value={form.secrets.password ?? ''}
                    onChange={(event) => updateSecret('password', event.target.value)}
                  />
                  <Input
                    label="Tabla"
                    value={config.table ?? ''}
                    onChange={(event) => updateConfig('table', event.target.value)}
                  />
                  <Input
                    label="Consulta SELECT (opcional)"
                    value={config.query ?? ''}
                    onChange={(event) => updateConfig('query', event.target.value)}
                  />
                </>
              ) : null}
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <label className="flex items-center gap-2 text-sm text-navy-700">
                <input
                  type="checkbox"
                  checked={form.fullRefresh}
                  onChange={(event) =>
                    setForm((current) =>
                      current ? { ...current, fullRefresh: event.target.checked } : current,
                    )
                  }
                />
                Full refresh
              </label>
              <Input
                label="Campo incremental"
                value={form.incrementalField}
                onChange={(event) =>
                  setForm((current) =>
                    current ? { ...current, incrementalField: event.target.value } : current,
                  )
                }
                disabled={form.fullRefresh}
              />
              <Input
                label="Máx. fallos"
                type="number"
                min={1}
                max={20}
                value={String(form.maxFailures)}
                onChange={(event) =>
                  setForm((current) =>
                    current
                      ? { ...current, maxFailures: Number(event.target.value) || 1 }
                      : current,
                  )
                }
              />
            </div>

            {error ? (
              <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">{error}</p>
            ) : null}

            {testResult ? (
              <div className="rounded-lg border border-navy-100 p-3">
                <p className="text-sm font-bold text-navy-900">
                  Muestra ({testResult.source_total} filas en origen)
                </p>
                <div className="mt-2 max-h-48 overflow-auto text-xs">
                  <pre className="whitespace-pre-wrap font-mono text-navy-600">
                    {JSON.stringify(testResult.rows.slice(0, 5), null, 2)}
                  </pre>
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => void test()} loading={testPayload.isPending || testSaved.isPending}>
                <Cable className="h-4 w-4" aria-hidden />
                Probar conexión
              </Button>
              <Button type="submit" loading={create.isPending || update.isPending}>
                Guardar
              </Button>
            </div>
          </form>
        </div>
      ) : null}

      {runsFor ? (
        <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-navy-900/50 p-4">
          <div className="my-8 w-full max-w-2xl space-y-3 rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-navy-900">
                Historial · {runsFor.name}
              </h3>
              <Button variant="ghost" onClick={() => setRunsFor(null)}>
                Cerrar
              </Button>
            </div>
            {runs.isLoading ? <p className="text-sm text-navy-500">Cargando…</p> : null}
            {(runs.data ?? []).length === 0 ? (
              <p className="text-sm text-navy-500">Sin ejecuciones.</p>
            ) : null}
            <ul className="space-y-2">
              {(runs.data ?? []).map((item) => (
                <li key={item.id} className="rounded-md border border-navy-100 p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      {runStatus(item)}
                      <span className="text-xs text-navy-400">{item.trigger}</span>
                    </span>
                    <span className="flex items-center gap-1 text-xs text-navy-400">
                      <Clock className="h-3 w-3" aria-hidden />
                      {item.started_at
                        ? new Date(item.started_at).toLocaleString('es-MX')
                        : '—'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-navy-500">
                    filas: {String(item.stats?.total ?? 0)} · válidas:{' '}
                    {String(item.stats?.valid ?? 0)} · errores:{' '}
                    {String(item.stats?.invalid ?? 0)}
                  </p>
                  {item.error ? (
                    <p className="mt-1 text-xs text-red-700">{item.error}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  )
}
