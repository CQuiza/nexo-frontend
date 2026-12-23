import { useEffect, useMemo, useRef, useState } from 'react'
import { Layers, Plus } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useGisLayers, type GisLayer } from '@/features/gis/api'
import { GridSpacingControl } from '@/shared/map/mapChrome'
import { parseGridSpacing } from '@/shared/map/mapChromeConfig'
import { Button } from '@/shared/ui/Button'
import { CreateWidgetDialog } from './CreateWidgetDialog'
import { ExplorerMap } from './components/ExplorerMap'
import { HistogramPanel } from './components/HistogramPanel'
import { Legend } from './components/Legend'
import { SelectionPanel, type SelectedFeature } from './components/SelectionPanel'
import { ThemePanel } from './components/ThemePanel'
import { useExplorerAnalysis, useExplorerCatalog, useExplorerMetadata } from './api'
import {
  decodeSpec,
  defaultSpec,
  encodeSpec,
  specIsSupported,
  type ThematicSpec,
} from './spec'

const EMPTY_LAYERS: GisLayer[] = []
const selectClass =
  'h-9 w-full border border-line bg-surface px-2 text-[13px] text-ink-900 focus:border-ink-900 focus:outline-none'
const MAX_DATASETS = 8

interface InitialState {
  datasets: string[]
  target: string | null
  spec: ThematicSpec | null
  view: [number, number, number] | null
  basemap: 'osm' | 'satellite'
  gridM: number
}

function readInitialState(params: URLSearchParams): InitialState {
  const datasets = (params.get('datasets') ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, MAX_DATASETS)
  const targetParam = params.get('target')
  const target = targetParam || datasets[0] || null
  if (target && !datasets.includes(target)) datasets.unshift(target)
  const spec = decodeSpec(params.get('theme'))
  const viewParts = (params.get('view') ?? '').split(',').map(Number)
  const view =
    viewParts.length === 3 && viewParts.every((item) => Number.isFinite(item))
      ? ([viewParts[0], viewParts[1], viewParts[2]] as [number, number, number])
      : null
  const basemap = params.get('basemap') === 'satellite' ? 'satellite' : 'osm'
  const gridM = parseGridSpacing(params.get('grid'))
  return { datasets, target, spec, view, basemap, gridM }
}

export function ExplorerPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initial = useRef(readInitialState(searchParams)).current
  const initialViewRef = useRef(initial.view)

  const layersQuery = useGisLayers()
  const catalogQuery = useExplorerCatalog()

  const [selected, setSelected] = useState<string[]>(initial.datasets)
  const [target, setTarget] = useState<string | null>(initial.target)
  const [spec, setSpec] = useState<ThematicSpec | null>(initial.spec)
  const [basemap, setBasemap] = useState<'osm' | 'satellite'>(initial.basemap)
  const [gridM, setGridM] = useState(initial.gridM)
  const [view, setView] = useState<[number, number, number] | null>(initial.view)
  const [bounds, setBounds] = useState<[number, number, number, number] | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selection, setSelection] = useState<SelectedFeature[]>([])

  const layers = layersQuery.data ?? EMPTY_LAYERS
  const metadataQuery = useExplorerMetadata(target)

  const metadata =
    metadataQuery.data && metadataQuery.data.dataset.id === target
      ? metadataQuery.data
      : undefined
  const targetLayer = useMemo(
    () => layers.find((layer) => layer.dataset_id === target) ?? null,
    [layers, target],
  )
  const activeLayers = useMemo(
    () => layers.filter((layer) => selected.includes(layer.dataset_id)),
    [layers, selected],
  )

  useEffect(() => {
    if (!layers.length) return
    const available = new Set(layers.map((layer) => layer.dataset_id))
    setSelected((current) => {
      const kept = current.filter((id) => available.has(id))
      return kept.length ? kept : [layers[0].dataset_id]
    })
  }, [layers])

  useEffect(() => {
    if (!layers.length) return
    const available = new Set(layers.map((layer) => layer.dataset_id))
    if (target && available.has(target)) {
      if (!selected.includes(target)) setSelected((current) => [...current, target])
      return
    }
    const fallback =
      selected.find((id) => available.has(id)) ?? layers[0].dataset_id
    setTarget(fallback)
  }, [layers, selected, target])

  useEffect(() => {
    setBounds(null)
  }, [target])

  const specReady = Boolean(
    spec &&
      metadata &&
      metadata.dataset.id === target &&
      specIsSupported(spec, metadata.fields),
  )

  useEffect(() => {
    if (!metadata) return
    if (spec && specIsSupported(spec, metadata.fields)) return
    setSpec(defaultSpec(metadata.fields))
  }, [metadata, spec])

  const analysisQuery = useExplorerAnalysis(
    specReady ? target : null,
    specReady ? spec : null,
  )
  const analysis = analysisQuery.isError ? null : (analysisQuery.data ?? null)

  const specKey = spec ? JSON.stringify(spec) : ''
  useEffect(() => {
    setSelection([])
  }, [target, specKey])

  useEffect(() => {
    const params = new URLSearchParams()
    if (selected.length) params.set('datasets', selected.join(','))
    if (target) params.set('target', target)
    if (spec) params.set('theme', encodeSpec(spec))
    if (view) {
      params.set(
        'view',
        `${view[0].toFixed(5)},${view[1].toFixed(5)},${view[2].toFixed(2)}`,
      )
    }
    if (basemap !== 'osm') params.set('basemap', basemap)
    params.set('grid', String(gridM))
    const query = params.toString()
    if (query !== searchParams.toString()) {
      setSearchParams(params, { replace: true })
    }
  }, [selected, target, spec, view, basemap, gridM, searchParams, setSearchParams])

  function toggleLayer(id: string) {
    const next = selected.includes(id)
      ? selected.filter((item) => item !== id)
      : [...selected, id]
    setSelected(next)
    if (target === id && !next.includes(id)) {
      setTarget(next[0] ?? null)
    }
  }

  function chooseTarget(id: string) {
    setTarget(id)
    setSelected((current) => (current.includes(id) ? current : [...current, id]))
  }

  const error =
    (layersQuery.error instanceof Error ? layersQuery.error.message : null) ??
    (catalogQuery.error instanceof Error ? catalogQuery.error.message : null) ??
    (metadataQuery.error instanceof Error ? metadataQuery.error.message : null) ??
    (analysisQuery.error instanceof Error ? analysisQuery.error.message : null)

  const filters = spec?.filters ?? []
  const focusBbox =
    metadata?.dataset.bbox ?? targetLayer?.bbox ?? null
  const hasThemeProperties =
    Boolean(analysis?.spec.source) ||
    (analysis?.resolved?.some((item) => item.property.startsWith('__')) ?? false)
  const sourceLayers = useMemo(
    () =>
      layers
        .filter(
          (layer) =>
            layer.dataset_id !== target && layer.geometry_type === 'circle',
        )
        .map((layer) => ({ dataset_id: layer.dataset_id, name: layer.name })),
    [layers, target],
  )
  const targetTilesUrl =
    target && analysis && hasThemeProperties
      ? `/api/v1/explorer/datasets/${target}/tiles/{z}/{x}/{y}?spec=${encodeURIComponent(
          encodeSpec(analysis.spec),
        )}`
      : null
  const canCreateWidget = Boolean(
    metadata &&
      metadata.dataset.visibility === 'public' &&
      spec &&
      analysis &&
      !analysisQuery.isFetching,
  )
  const widgetBbox =
    bounds ??
    metadata?.dataset.bbox ?? [-74, 4, -73, 5]

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-ink-900/20 pb-4">
        <div>
          <p className="micro">Explorador</p>
          <h2 className="mt-1 font-display text-[clamp(26px,3.2vw,38px)] font-bold leading-[1.05] tracking-[-0.02em] text-ink-900">
            Exploración temática
          </h2>
          <p className="mt-1 text-[12.5px] text-ink-500">
            Clasifica campos, ajusta umbrales y comparte el tema con la URL.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Mapa base"
            className={`${selectClass} w-auto`}
            value={basemap}
            onChange={(event) =>
              setBasemap(event.target.value as 'osm' | 'satellite')
            }
          >
            <option value="osm">OpenStreetMap</option>
            <option value="satellite">Satélite</option>
          </select>
          <div className="flex items-center border border-line bg-surface px-2 py-1">
            <GridSpacingControl
              value={gridM}
              onChange={setGridM}
              compact
            />
          </div>
          {metadata ? (
            <Button
              size="sm"
              variant="secondary"
              disabled={!canCreateWidget}
              title={
                metadata.dataset.visibility !== 'public'
                  ? 'El widget público requiere que el dataset sea público.'
                  : 'Crear un widget de mapa de solo lectura en un tablero'
              }
              onClick={() => setDialogOpen(true)}
            >
              <Plus className="h-4 w-4" aria-hidden />
              Crear widget
            </Button>
          ) : null}
        </div>
      </header>

      {error ? (
        <div
          role="alert"
          className="border border-danger/30 bg-danger/5 p-3 text-[12.5px] text-danger"
        >
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <aside className="space-y-3 lg:max-h-[calc(100vh-8rem)] lg:overflow-auto lg:pr-1">
          <section className="border border-line bg-surface p-4">
            <h3 className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-600">
              <Layers className="h-4 w-4 text-gold" aria-hidden />
              Capas
            </h3>
            {layersQuery.isLoading ? (
              <p className="text-xs text-ink-500">Cargando capas…</p>
            ) : null}
            {!layersQuery.isLoading && !layersQuery.isError && layers.length === 0 ? (
              <p className="text-xs text-ink-500">
                No hay capas geoespaciales publicadas todavía.
              </p>
            ) : null}
            <ul className="space-y-1">
              {layers.map((layer) => (
                <li key={layer.dataset_id}>
                  <label className="flex items-center gap-2 px-2 py-1.5 text-[12.5px] transition-colors hover:bg-ink-50">
                    <input
                      type="checkbox"
                      checked={selected.includes(layer.dataset_id)}
                      onChange={() => toggleLayer(layer.dataset_id)}
                    />
                    <span className="flex-1 text-ink-700">{layer.name}</span>
                    <span className="text-[10px] text-ink-400">
                      {layer.geometry_type}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </section>

          <section className="border border-line bg-surface p-4">
            <label className="block text-[11px] font-semibold text-ink-600">
              Capa a tematizar
              <select
                aria-label="Capa a tematizar"
                className={`${selectClass} mt-1`}
                value={target ?? ''}
                disabled={!layers.length}
                onChange={(event) => chooseTarget(event.target.value)}
              >
                {!target ? <option value="">Sin capa…</option> : null}
                {(activeLayers.length ? activeLayers : layers).map((layer) => (
                  <option key={layer.dataset_id} value={layer.dataset_id}>
                    {layer.name}
                  </option>
                ))}
              </select>
            </label>
            {selected.length > MAX_DATASETS ? (
              <p className="mt-2 text-[11px] text-danger">
                Máximo {MAX_DATASETS} capas visibles.
              </p>
            ) : null}
          </section>

          {target && metadata && catalogQuery.data && spec && specReady ? (
            <ThemePanel
              metadata={metadata}
              catalog={catalogQuery.data}
              spec={spec}
              analysis={analysis}
              onChange={setSpec}
              sourceLayers={sourceLayers}
            />
          ) : (
            <section className="border border-line bg-surface p-4 text-xs text-ink-500">
              {layersQuery.isLoading || metadataQuery.isLoading || catalogQuery.isLoading
                ? 'Cargando metadatos del tema…'
                : 'Elige una capa con campos tematizables para comenzar.'}
            </section>
          )}
        </aside>

        <div className="min-w-0 space-y-4">
          <div className="relative h-[62vh] min-h-[420px] overflow-hidden border border-line bg-ink-50">
            <ExplorerMap
              layers={activeLayers}
              targetId={target}
              analysis={analysis}
              filters={filters}
              basemap={basemap}
              initialView={initialViewRef.current}
              focusBbox={focusBbox}
              tilesUrlOverride={targetTilesUrl}
              gridSpacingM={gridM}
              onViewChange={setView}
              onBoundsChange={setBounds}
              onSelectFeature={(feature, additive) => {
                if (!feature) {
                  if (!additive) setSelection([])
                  return
                }
                setSelection((current) => {
                  if (!additive) return [feature]
                  return current.some((item) => item.id === feature.id)
                    ? current.filter((item) => item.id !== feature.id)
                    : [...current, feature]
                })
              }}
            />
            {analysis ? (
              <div className="absolute bottom-4 right-4 z-20 max-w-[270px]">
                <Legend analysis={analysis} />
              </div>
            ) : null}
            {analysisQuery.isFetching ? (
              <div className="absolute left-3 top-3 border border-line bg-surface/90 px-2 py-1 text-[10px] text-ink-500">
                Analizando…
              </div>
            ) : null}
            {analysis ? (
              <div className="pointer-events-none absolute bottom-12 left-3 border border-line bg-surface/90 px-2 py-1 text-[10px] text-ink-500">
                Clic selecciona · Shift+clic suma
              </div>
            ) : null}
          </div>

          {analysis && selection.length ? (
            <SelectionPanel
              selection={selection}
              analysis={analysis}
              onClear={() => setSelection([])}
            />
          ) : null}

          {analysis ? (
            <HistogramPanel analysis={analysis} />
          ) : (
            <section className="border border-line bg-surface p-4 text-xs text-ink-500">
              Selecciona un tema válido para ver su distribución y estadísticos.
            </section>
          )}
        </div>
      </div>

      {dialogOpen && metadata && spec && analysis ? (
        <CreateWidgetDialog
          datasetId={metadata.dataset.id}
          datasetName={metadata.dataset.name}
          theme={analysis.spec}
          viewBbox={widgetBbox}
          basemap={basemap}
          gridM={gridM}
          defaultTitle={`${metadata.dataset.name} — ${
            analysis.fields[0]?.label ?? analysis.spec.field
          }`}
          onClose={() => setDialogOpen(false)}
        />
      ) : null}
    </div>
  )
}
