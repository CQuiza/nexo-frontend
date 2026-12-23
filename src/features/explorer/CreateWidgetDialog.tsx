import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { useDashboards } from '@/features/analytics/api'
import { Button } from '@/shared/ui/Button'
import type { ThematicSpec } from './spec'

async function problem(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: string; title?: string }
    return body.detail || body.title || 'La operación falló.'
  } catch {
    return 'La operación falló.'
  }
}

export interface CreateWidgetDialogProps {
  datasetId: string
  datasetName: string
  theme: ThematicSpec
  viewBbox: [number, number, number, number]
  basemap: 'osm' | 'satellite'
  gridM?: number
  defaultTitle: string
  onClose: () => void
}

export function CreateWidgetDialog({
  datasetId,
  datasetName,
  theme,
  viewBbox,
  basemap,
  gridM = 500,
  defaultTitle,
  onClose,
}: CreateWidgetDialogProps) {
  const auth = useAuth()
  const dashboards = useDashboards()
  const [dashboardId, setDashboardId] = useState('')
  const [title, setTitle] = useState(defaultTitle)
  const [description, setDescription] = useState('')
  const [aspect, setAspect] = useState<'16:9' | '4:3' | 'auto'>('16:9')
  const [error, setError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [created, setCreated] = useState<{ id: string; title: string } | null>(null)

  useEffect(() => {
    if (dashboardId) return
    const first = (dashboards.data ?? []).find((item) => item.status !== 'archived')
    if (first) setDashboardId(first.id)
  }, [dashboards.data, dashboardId])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  async function createWidget() {
    setError(null)
    if (!dashboardId) {
      setError('Selecciona un tablero destino.')
      return
    }
    setCreating(true)
    try {
      const config = {
        v: 1,
        theme,
        view: { bbox: viewBbox, basemap, aspect, legend: true, grid_m: gridM },
      }
      const response = await auth.request(
        `/api/v1/analytics/dashboards/${dashboardId}/widgets`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'map',
            title: title.trim() || defaultTitle,
            description: description.trim(),
            dataset_id: datasetId,
            config,
            width: 12,
          }),
        },
      )
      if (!response.ok) throw new Error(await problem(response))
      setCreated({ id: dashboardId, title })
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'No se pudo crear el widget.')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 p-4"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-map-widget-title"
        className="max-h-[90vh] w-full max-w-md overflow-y-auto border border-line bg-surface p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="micro">Widget de mapa</p>
            <h3
              id="create-map-widget-title"
              className="mt-1 font-display text-xl font-bold text-ink-900"
            >
              Crear widget estático
            </h3>
            <p className="mt-1 text-[12px] text-ink-500">
              {datasetName} · se publicará con el tablero seleccionado.
            </p>
          </div>
          <button
            type="button"
            aria-label="Cerrar"
            className="text-ink-400 hover:text-ink-900"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {created ? (
          <div className="mt-4 space-y-3">
            <p className="border border-ink-900/15 bg-canvas p-3 text-[12.5px] text-ink-700">
              Widget <strong>{created.title}</strong> creado en el tablero.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                to={`/gestion/indicadores/${created.id}`}
                className="inline-flex h-9 items-center border border-ink-900 bg-ink-900 px-3 text-[12.5px] font-semibold text-white"
              >
                Ir al tablero
              </Link>
              <Button size="sm" variant="secondary" onClick={onClose}>
                Cerrar
              </Button>
            </div>
            <p className="text-[11px] text-ink-500">
              Revisa y publica el tablero para que el mapa quede visible en su enlace
              público. Al publicar una nueva versión del dataset, el tema se recalcula
              con la misma regla.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <label className="block text-[11px] font-semibold text-ink-600">
              Tablero destino
              <select
                aria-label="Tablero destino"
                className="mt-1 h-9 w-full border border-line bg-surface px-2 text-[13px]"
                value={dashboardId}
                disabled={dashboards.isLoading}
                onChange={(event) => setDashboardId(event.target.value)}
              >
                {!dashboardId ? <option value="">Selecciona…</option> : null}
                {(dashboards.data ?? [])
                  .filter((item) => item.status !== 'archived')
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title} · {item.status} · {item.visibility}
                    </option>
                  ))}
              </select>
            </label>
            {dashboards.isError ? (
              <p className="text-[11px] text-danger" role="alert">
                {dashboards.error instanceof Error
                  ? dashboards.error.message
                  : 'No se pudieron cargar los tableros.'}
              </p>
            ) : null}
            <label className="block text-[11px] font-semibold text-ink-600">
              Título del widget
              <input
                className="mt-1 h-9 w-full border border-line bg-surface px-2 text-[13px]"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Mapa de habitantes"
              />
            </label>
            <label className="block text-[11px] font-semibold text-ink-600">
              Proporción del mapa
              <select
                className="mt-1 h-9 w-full border border-line bg-surface px-2 text-[13px]"
                value={aspect}
                onChange={(event) =>
                  setAspect(event.target.value as '16:9' | '4:3' | 'auto')
                }
              >
                <option value="16:9">16:9</option>
                <option value="4:3">4:3</option>
                <option value="auto">Automática según el encuadre</option>
              </select>
            </label>
            <label className="block text-[11px] font-semibold text-ink-600">
              Descripción del widget (opcional)
              <textarea
                aria-label="Descripción del widget"
                className="mt-1 min-h-[76px] w-full resize-y border border-line bg-surface px-2 py-1.5 text-[13px] text-ink-900 placeholder:text-ink-300 focus:border-ink-900 focus:outline-none"
                maxLength={1000}
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Explica brevemente el fenómeno o dinámica que representa el mapa."
              />
            </label>
            <p className="-mt-1 text-right text-[10px] text-ink-400">
              {description.length}/1000
            </p>
            <p className="text-[11px] text-ink-500">
              El widget guarda la regla temática, la grilla ({gridM} m) y el encuadre
              actual; el público lo verá en modo de solo lectura con norte, escala,
              leyenda y descarga PNG/PDF. La descripción se puede editar después desde
              el tablero.
            </p>
            {error ? (
              <p className="text-[11px] text-danger" role="alert">
                {error}
              </p>
            ) : null}
            <div className="flex gap-2 pt-1">
              <Button
                size="sm"
                loading={creating}
                disabled={!dashboardId || dashboards.isLoading}
                onClick={() => void createWidget()}
              >
                Crear widget
              </Button>
              <Button size="sm" variant="ghost" onClick={onClose}>
                Cancelar
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
