import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import * as maplibregl from 'maplibre-gl'
import { setWorkerUrl } from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import type { Map as MapLibreMap, MapMouseEvent } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import {
  Download,
  ExternalLink,
  Layers,
  MapPin,
  MousePointer2,
  PenLine,
  Printer,
  RotateCcw,
  Square,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '@/features/auth/auth-context'
import {
  downloadLayerExport,
  useAreaAnalysis,
  useGisLayers,
  useWithinAnalysis,
  type AnalysisResult,
  type GisLayer,
} from './api'
import { Button } from '@/shared/ui/Button'
import { drawMapChromeToCanvas } from '@/shared/map/exportChrome'
import {
  GridSpacingControl,
  MapChromeOverlay,
} from '@/shared/map/mapChrome'
import { useMapChrome } from '@/shared/map/useMapChrome'
import { useToast } from '@/shared/ui/toast-context'

setWorkerUrl(maplibreWorkerUrl)

const OSM_STYLE = {
  version: 8,
  glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [
    { id: 'background', type: 'background', paint: { 'background-color': '#e0e0e0' } },
    { id: 'osm', type: 'raster', source: 'osm' },
  ],
} as never

const SATELLITE_STYLE = {
  version: 8,
  glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
  sources: {
    satellite: {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      attribution: 'Esri World Imagery',
    },
  },
  layers: [
    { id: 'background', type: 'background', paint: { 'background-color': '#1f1e20' } },
    { id: 'satellite', type: 'raster', source: 'satellite' },
  ],
} as never

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character] ?? character,
  )
}

const selectClass =
  'h-9 w-full border border-line bg-surface px-2 text-[13px] text-ink-900 placeholder:text-ink-300 focus:border-ink-900 focus:outline-none'

function layerQuery(filter: string | null, bbox: string | null) {
  const params = new URLSearchParams()
  if (filter) params.set('filter', filter)
  if (bbox) params.set('bbox', bbox)
  return params.toString()
}

function tileUrl(
  layer: GisLayer,
  filter: string | null,
  filterField: string,
  bbox: string | null,
) {
  const applies =
    Boolean(filter) && layer.popup_fields.some((field) => field.name === filterField)
  const query = layerQuery(applies ? filter : null, bbox)
  if (!query) return layer.tiles_url
  const separator = layer.tiles_url.includes('?') ? '&' : '?'
  return `${layer.tiles_url}${separator}${query}`
}

export function MapPage({ publicMode = false }: { publicMode?: boolean } = {}) {
  const auth = useAuth()
  const [searchParams] = useSearchParams()
  const focusDataset = searchParams.get('dataset')
  const layers = useGisLayers(publicMode)
  const areaAnalysis = useAreaAnalysis()
  const withinAnalysis = useWithinAnalysis()
  const { pushToast } = useToast()

  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const trackedRef = useRef<string[]>([])
  const selectedRef = useRef<string[]>([])
  const tokenRef = useRef<string | null>(null)
  const [ready, setReady] = useState(false)
  const [styleVersion, setStyleVersion] = useState(0)
  const [base, setBase] = useState<'osm' | 'satellite'>('osm')
  const [gridM, setGridM] = useState(500)
  const appliedBaseRef = useRef<'osm' | 'satellite'>('osm')
  const baseRequestRef = useRef(0)
  const [selected, setSelected] = useState<string[]>([])
  const [opacities, setOpacities] = useState<Record<string, number>>({})
  const [filterField, setFilterField] = useState('')
  const [appliedField, setAppliedField] = useState('')
  const [filterOp, setFilterOp] = useState('eq')
  const [filterValue, setFilterValue] = useState('')
  const [filter, setFilter] = useState<string | null>(null)
  const [bbox, setBbox] = useState<string | null>(null)
  const [drawMode, setDrawMode] = useState(false)
  const [area, setArea] = useState<Record<string, unknown> | null>(null)
  const [areaResult, setAreaResult] = useState<AnalysisResult | null>(null)
  const [withinResult, setWithinResult] = useState<AnalysisResult | null>(null)
  const [wmsUrl, setWmsUrl] = useState('')
  const [wmsLayer, setWmsLayer] = useState('')
  const [wmsAdded, setWmsAdded] = useState(false)
  const [wmsOptions, setWmsOptions] = useState<{ name: string; title: string }[]>([])
  const [wmsLoading, setWmsLoading] = useState(false)
  const [wmsMessage, setWmsMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  selectedRef.current = selected
  tokenRef.current = auth.accessToken
  const chrome = useMapChrome(ready ? mapRef.current : null, {
    gridSpacingM: gridM,
    readyKey: `${ready}-${styleVersion}`,
  })
  const areaAnalysisRef = useRef(areaAnalysis)
  const withinAnalysisRef = useRef(withinAnalysis)
  areaAnalysisRef.current = areaAnalysis
  withinAnalysisRef.current = withinAnalysis

  const activeLayers = useMemo(
    () => (layers.data ?? []).filter((layer) => selected.includes(layer.dataset_id)),
    [layers.data, selected],
  )
  const primary = activeLayers[0] ?? null
  const popupFields = activeLayers[0]?.popup_fields ?? []

  useEffect(() => {
    if (!layers.data?.length) return
    setSelected((current) =>
      current.length ? current : layers.data!.slice(0, 2).map((layer) => layer.dataset_id),
    )
  }, [layers.data])

  useEffect(() => {
    if (!focusDataset || !layers.data?.some((layer) => layer.dataset_id === focusDataset)) return
    setSelected([focusDataset])
  }, [focusDataset, layers.data])

  useEffect(() => {
    if (!ready) return
    const target = focusDataset
      ? layers.data?.find((layer) => layer.dataset_id === focusDataset)
      : activeLayers.find((layer) => layer.bbox)
    if (target?.bbox) fitLayer(target)
  }, [ready, focusDataset, layers.data, activeLayers])

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: OSM_STYLE,
      center: [-74.1, 4.6],
      zoom: 6,
      canvasContextAttributes: { preserveDrawingBuffer: true },
      transformRequest: (url) => {
        if (url.includes('/api/v1/gis/') && tokenRef.current) {
          return { url, headers: { Authorization: `Bearer ${tokenRef.current}` } }
        }
        if (url.includes('/api/v1/gis/')) {
          const impersonation = window.sessionStorage.getItem('nexo.impersonation_token')
          if (impersonation) return { url, headers: { 'X-Impersonation-Token': impersonation } }
        }
        return { url }
      },
    })
    map.addControl(new maplibregl.NavigationControl(), 'top-right')
    map.on('load', () => setReady(true))
    map.on('error', (event) => {
      const sourceId = (event as { sourceId?: string }).sourceId
      if (sourceId?.startsWith('gis-')) {
        setError('No se pudo cargar una tesela. Revisa la capa o reintenta.')
      }
    })
    map.on('click', (event) => {
      const layerIds = selectedRef.current.flatMap((id) =>
        (map.getStyle().layers ?? [])
          .filter((layer) => layer.id.startsWith(`${id}-`) && layer.type !== 'line')
          .map((layer) => layer.id),
      )
      const features = map.queryRenderedFeatures(event.point, { layers: layerIds })
      const feature = features[0]
      if (!feature) return
      const properties = Object.fromEntries(
        Object.entries(feature.properties ?? {}).filter(([key]) => key !== '__id'),
      )
      const rows = Object.entries(properties)
        .map(
          ([key, value]) =>
            `<div style="display:flex;gap:8px;font-size:12px"><strong style="color:#2a292b">${escapeHtml(key)}</strong><span style="color:#4a494c">${escapeHtml(value)}</span></div>`,
        )
        .join('')
      new maplibregl.Popup({ closeButton: true, maxWidth: '320px' })
        .setLngLat(event.lngLat)
        .setHTML(
          `<div style="font-family:Manrope,system-ui,sans-serif;display:grid;gap:4px">${rows}</div>`,
        )
        .addTo(map)
    })
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    for (const id of trackedRef.current) {
      if (map.getLayer(id)) map.removeLayer(id)
    }
    for (const id of trackedRef.current) {
      if (map.getSource(id)) map.removeSource(id)
    }
    trackedRef.current = []
    for (const layer of activeLayers) {
      const sourceId = `gis-${layer.dataset_id}`
      if (!map.getSource(sourceId)) {
        map.addSource(sourceId, {
          type: 'vector',
          tiles: [tileUrl(layer, filter, appliedField, bbox)],
          minzoom: 0,
          maxzoom: 20,
        })
        trackedRef.current.push(sourceId)
      }
      layer.layers.forEach((spec, index) => {
        const style = {
          ...spec,
          id: `${layer.dataset_id}-${index}`,
          source: sourceId,
          'source-layer': (spec as Record<string, unknown>)['source-layer'] ?? 'layer',
        } as Record<string, unknown>
        const paint = { ...((style.paint as Record<string, unknown> | undefined) ?? {}) }
        const opacity = opacities[layer.dataset_id] ?? layer.opacity
        for (const key of ['fill-opacity', 'line-opacity', 'circle-opacity']) {
          if (key in paint) paint[key] = opacity
        }
        style.paint = paint
        const layerId = style.id as string
        if (map.getLayer(layerId)) map.removeLayer(layerId)
        map.addLayer(style as never)
        trackedRef.current.push(layerId)
      })
    }
  }, [activeLayers, filter, appliedField, bbox, ready, opacities, styleVersion])

  useEffect(() => {
    const map = mapRef.current
    if (!map || appliedBaseRef.current === base) return
    appliedBaseRef.current = base
    setReady(false)
    for (const id of trackedRef.current) {
      if (map.getLayer(id)) map.removeLayer(id)
    }
    for (const id of trackedRef.current) {
      if (map.getSource(id)) map.removeSource(id)
    }
    trackedRef.current = []
    const requestId = ++baseRequestRef.current
    map.setStyle(base === 'osm' ? OSM_STYLE : SATELLITE_STYLE, { diff: false })
    map.once('style.load', () => {
      if (baseRequestRef.current !== requestId) return
      trackedRef.current = []
      setReady(true)
      setStyleVersion((version) => version + 1)
    })
  }, [base])

  function toggleLayer(layer: GisLayer) {
    setSelected((current) =>
      current.includes(layer.dataset_id)
        ? current.filter((id) => id !== layer.dataset_id)
        : [...current, layer.dataset_id],
    )
  }

  function fitLayer(layer: GisLayer) {
    const map = mapRef.current
    if (!map || !layer.bbox) return
    const [minx, miny, maxx, maxy] = layer.bbox
    map.fitBounds(
      [
        [minx, miny],
        [maxx, maxy],
      ],
      { padding: 60, maxZoom: 15, duration: 600 },
    )
  }

  function applyFilter(event: FormEvent) {
    event.preventDefault()
    if (!filterField || !filterValue) {
      setFilter(null)
      return
    }
    setAppliedField(filterField)
    setFilter(`${filterField}:${filterOp}:${filterValue}`)
  }

  function clearArea() {
    const map = mapRef.current
    setArea(null)
    setAreaResult(null)
    setWithinResult(null)
    setBbox(null)
    if (map?.getLayer('draw-area-fill')) map.removeLayer('draw-area-fill')
    if (map?.getLayer('draw-area-line')) map.removeLayer('draw-area-line')
    if (map?.getSource('draw-area')) map.removeSource('draw-area')
  }

  useEffect(() => {
    const map = mapRef.current
    if (!map || !drawMode) return
    map.dragPan.disable()
    let start: maplibregl.LngLat | null = null
    const setGeometry = (geometry: Record<string, unknown>) => {
      const source = map.getSource('draw-area') as maplibregl.GeoJSONSource | undefined
      if (source) source.setData(geometry as never)
      else {
        map.addSource('draw-area', { type: 'geojson', data: geometry as never })
        map.addLayer({
          id: 'draw-area-fill',
          type: 'fill',
          source: 'draw-area',
          paint: { 'fill-color': '#a9803a', 'fill-opacity': 0.15 },
        })
        map.addLayer({
          id: 'draw-area-line',
          type: 'line',
          source: 'draw-area',
          paint: { 'line-color': '#a9803a', 'line-width': 2, 'line-dasharray': [2, 1] },
        })
      }
    }
    const bounds = (a: maplibregl.LngLat, b: maplibregl.LngLat) => ({
      minx: Math.min(a.lng, b.lng),
      miny: Math.min(a.lat, b.lat),
      maxx: Math.max(a.lng, b.lng),
      maxy: Math.max(a.lat, b.lat),
    })
    const onDown = (event: MapMouseEvent) => {
      start = event.lngLat
    }
    const onMove = (event: MapMouseEvent) => {
      if (!start) return
      const b = bounds(start, event.lngLat)
      setGeometry({
        type: 'Polygon',
        coordinates: [
          [
            [b.minx, b.miny],
            [b.maxx, b.miny],
            [b.maxx, b.maxy],
            [b.minx, b.maxy],
            [b.minx, b.miny],
          ],
        ],
      })
    }
    const onUp = (event: MapMouseEvent) => {
      if (!start) return
      const b = bounds(start, event.lngLat)
      start = null
      const geometry = {
        type: 'Polygon',
        coordinates: [
          [
            [b.minx, b.miny],
            [b.maxx, b.miny],
            [b.maxx, b.maxy],
            [b.minx, b.maxy],
            [b.minx, b.miny],
          ],
        ],
      }
      setGeometry(geometry)
      setArea(geometry)
      setBbox(`${b.minx},${b.miny},${b.maxx},${b.maxy}`)
      setDrawMode(false)
      void areaAnalysisRef.current
        .mutateAsync(geometry)
        .then(setAreaResult)
        .catch((exc) => setError(exc instanceof Error ? exc.message : 'Análisis falló.'))
      if (primary) {
        void withinAnalysisRef.current
          .mutateAsync({ datasetId: primary.dataset_id, geometry })
          .then(setWithinResult)
          .catch(() => setWithinResult(null))
      }
    }
    map.on('mousedown', onDown)
    map.on('mousemove', onMove)
    map.on('mouseup', onUp)
    return () => {
      map.off('mousedown', onDown)
      map.off('mousemove', onMove)
      map.off('mouseup', onUp)
      map.dragPan.enable()
    }
  }, [drawMode, primary])

  async function loadWmsCapabilities() {
    const url = wmsPreview
    if (!url) return
    setWmsLoading(true)
    setWmsMessage(null)
    try {
      const response = await auth.request(
        `/api/v1/gis/wms/capabilities?url=${encodeURIComponent(url)}`,
      )
      if (!response.ok) throw new Error('El servicio WMS rechazó GetCapabilities.')
      const xml = new DOMParser().parseFromString(await response.text(), 'application/xml')
      if (xml.querySelector('parsererror')) throw new Error('Respuesta XML inválida.')
      const options = Array.from(xml.getElementsByTagName('Layer'))
        .map((node) => {
          const name =
            node.getElementsByTagName('Name')[0]?.textContent?.trim() ?? ''
          const title =
            node.getElementsByTagName('Title')[0]?.textContent?.trim() ?? name
          return name ? { name, title } : null
        })
        .filter((item): item is { name: string; title: string } => item !== null)
      setWmsOptions(options)
      if (options[0]) setWmsLayer(options[0].name)
      setWmsMessage(
        options.length ? `${options.length} capas disponibles.` : 'Sin capas en el servicio.',
      )
    } catch (exc) {
      setWmsOptions([])
      setWmsMessage(exc instanceof Error ? exc.message : 'No se pudieron leer las capacidades.')
    } finally {
      setWmsLoading(false)
    }
  }

  function addWms() {
    const map = mapRef.current
    if (!map || !wmsUrl || !wmsLayer) return
    const sep = wmsUrl.includes('?') ? '&' : '?'
    const getMap = `${wmsUrl}${sep}SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&BBOX={bbox-epsg-3857}&CRS=EPSG:3857&WIDTH=256&HEIGHT=256&FORMAT=image/png&TRANSPARENT=true&STYLES=&LAYERS=${encodeURIComponent(wmsLayer)}`
    const encoded = encodeURIComponent(getMap).replace(
      '%7Bbbox-epsg-3857%7D',
      '{bbox-epsg-3857}',
    )
    const proxy = `/api/v1/gis/wms/proxy?url=${encoded}`
    if (map.getLayer('wms-external')) map.removeLayer('wms-external')
    if (map.getSource('wms-external')) map.removeSource('wms-external')
    map.addSource('wms-external', { type: 'raster', tiles: [proxy], tileSize: 256 })
    map.addLayer({ id: 'wms-external', type: 'raster', source: 'wms-external', paint: { 'raster-opacity': 0.8 } })
    setWmsAdded(true)
    pushToast({ title: 'Capa WMS agregada', variant: 'success' })
  }

  function composedMapCanvas(): HTMLCanvasElement | null {
    const map = mapRef.current
    if (!map) return null
    const canvas = map.getCanvas()
    const composed = document.createElement('canvas')
    composed.width = canvas.width
    composed.height = canvas.height
    const context = composed.getContext('2d')
    if (!context) return null
    context.drawImage(canvas, 0, 0)
    drawMapChromeToCanvas(context, {
      canvasWidth: composed.width,
      canvasHeight: composed.height,
      mapWidth: chrome.grid?.width || composed.width,
      mapHeight: chrome.grid?.height || composed.height,
      chrome,
    })
    return composed
  }

  function downloadPng() {
    const map = mapRef.current
    if (!map) return
    const canvas = composedMapCanvas()
    if (!canvas) return
    const footer = 92
    const output = document.createElement('canvas')
    output.width = canvas.width
    output.height = canvas.height + footer
    const context = output.getContext('2d')
    if (!context) return
    context.drawImage(canvas, 0, 0)
    context.fillStyle = '#ffffff'
    context.fillRect(0, canvas.height, output.width, footer)
    context.fillStyle = '#2a292b'
    context.font = '600 16px system-ui'
    context.fillText('NEXO — Mapa territorial', 16, canvas.height + 26)
    context.font = '12px system-ui'
    context.fillStyle = '#6c6b6e'
    context.fillText(new Date().toLocaleString('es-MX'), 16, canvas.height + 44)
    const legend = activeLayers.flatMap((layer) =>
      layer.legend.map((entry) => `${layer.name}: ${entry.label}`),
    )
    context.fillText(legend.slice(0, 4).join(' · ') || 'Sin leyenda', 16, canvas.height + 62)
    context.fillText(
      `Atribución: ${activeLayers.map((layer) => layer.attribution).join(' · ') || 'NEXO'}`,
      16,
      canvas.height + 80,
    )
    const link = document.createElement('a')
    link.href = output.toDataURL('image/png')
    link.download = 'mapa-nexo.png'
    link.click()
  }

  async function downloadPdf() {
    const map = mapRef.current
    if (!map) return
    const composed = composedMapCanvas()
    if (!composed) return
    const { jsPDF } = await import('jspdf')
    const image = composed.toDataURL('image/png')
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
    pdf.setFontSize(16)
    pdf.text('NEXO — Mapa territorial', 14, 16)
    pdf.setFontSize(9)
    pdf.text(new Date().toLocaleString('es-MX'), 14, 22)
    pdf.addImage(image, 'PNG', 14, 28, 268, 150)
    let y = 184
    pdf.text(`Atribución: ${activeLayers.map((layer) => layer.attribution).join(' · ') || 'NEXO'}`, 14, y)
    y += 5
    const legend = activeLayers.flatMap((layer) =>
      layer.legend.map((entry) => `${layer.name}: ${entry.label} (${entry.color})`),
    )
    for (const entry of legend.slice(0, 8)) {
      pdf.text(entry, 14, y)
      y += 4
    }
    pdf.save('mapa-nexo.pdf')
  }

  async function exportLayer(format: string) {
    if (!primary) return
    try {
      await downloadLayerExport(
        auth.request,
        primary.dataset_id,
        format,
        filter ? [filter] : [],
        bbox,
      )
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'No se pudo exportar.')
    }
  }

  const mapError = error ?? (layers.error instanceof Error ? layers.error.message : null)
  const wmsSep = wmsUrl.includes('?') ? '&' : '?'
  const wmsPreview = wmsUrl
    ? `${wmsUrl}${wmsSep}SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities`
    : ''

  function openExplorer() {
    const map = mapRef.current
    const ids = selected.length
      ? selected
      : (layers.data ?? []).slice(0, 1).map((layer) => layer.dataset_id)
    const params = new URLSearchParams()
    if (ids.length) params.set('datasets', ids.join(','))
    if (ids[0]) params.set('target', ids[0])
    if (map) {
      const center = map.getCenter()
      params.set(
        'view',
        `${center.lng.toFixed(5)},${center.lat.toFixed(5)},${map.getZoom().toFixed(2)}`,
      )
    }
    if (base !== 'osm') params.set('basemap', base)
    window.open(
      `/gestion/explorador?${params.toString()}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  return (
    <div className={publicMode ? 'mx-auto max-w-shell px-5 pb-14 pt-7 sm:px-8 lg:pb-20' : 'space-y-4'}>
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-ink-900/20 pb-4">
        <div>
          <p className="micro">Visor</p>
          <h2 className="mt-1 font-display text-[clamp(26px,3.2vw,38px)] font-bold leading-[1.05] tracking-[-0.02em] text-ink-900">
            Mapa territorial
          </h2>
          <p className="mt-1 text-[12.5px] text-ink-500">
            Capas desde metadatos, teselas MVT y análisis espacial acotado.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex items-center border border-line bg-surface px-2 py-1">
            <GridSpacingControl value={gridM} onChange={setGridM} compact />
          </div>
          <select
            className={selectClass}
            value={base}
            onChange={(event) => setBase(event.target.value as 'osm' | 'satellite')}
          >
            <option value="osm">OpenStreetMap</option>
            <option value="satellite">Satélite</option>
          </select>
          {!publicMode ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={openExplorer}
              title="Abrir exploración temática en una pestaña nueva"
            >
              <ExternalLink className="h-4 w-4" aria-hidden />
              Explorador
            </Button>
          ) : null}
          <Button size="sm" variant="secondary" onClick={downloadPng}>
            <Download className="h-4 w-4" aria-hidden />
            PNG
          </Button>
          <Button size="sm" variant="secondary" onClick={() => void downloadPdf()}>
            <Printer className="h-4 w-4" aria-hidden />
            PDF
          </Button>
        </div>
      </header>

      {mapError ? (
        <div className="flex flex-wrap items-center gap-3 border border-danger/30 bg-danger/5 p-3 text-[12.5px] text-danger">
          <span>{mapError}</span>
          {layers.isError ? (
            <Button size="sm" variant="secondary" onClick={() => void layers.refetch()}>
              Reintentar
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-3">
          <section className="border border-line bg-surface p-4">
            <h3 className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-600">
              <Layers className="h-4 w-4 text-gold" aria-hidden />
              Capas
            </h3>
            {layers.isLoading ? <p className="text-xs text-navy-500">Cargando…</p> : null}
            {!layers.isLoading && !layers.isError && (layers.data ?? []).length === 0 ? (
              <p className="text-xs text-navy-500">
                No hay capas geoespaciales publicadas todavía.
              </p>
            ) : null}
            <ul className="space-y-1">
              {(layers.data ?? []).map((layer) => (
                <li key={layer.dataset_id}>
                  <label className="flex items-center gap-2 px-2 py-1.5 text-[12.5px] transition-colors hover:bg-ink-50">
                    <input
                      type="checkbox"
                      checked={selected.includes(layer.dataset_id)}
                      onChange={() => toggleLayer(layer)}
                    />
                    <span className="flex-1 text-navy-700">{layer.name}</span>
                    <span className="text-[10px] text-navy-400">{layer.geometry_type}</span>
                  </label>
                  {selected.includes(layer.dataset_id) ? (
                    <div className="ml-6 flex flex-wrap items-center gap-2 px-2 pb-1">
                      <span className="text-[10px] text-navy-400">Opacidad</span>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.1}
                        value={opacities[layer.dataset_id] ?? layer.opacity}
                        onChange={(event) =>
                          setOpacities((current) => ({
                            ...current,
                            [layer.dataset_id]: Number(event.target.value),
                          }))
                        }
                      />
                      {layer.bbox ? (
                        <Button size="sm" variant="ghost" onClick={() => fitLayer(layer)}>
                          Centrar
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>

          <section className="border border-line bg-surface p-4">
            <h3 className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-600">Filtro global</h3>
            <form className="space-y-2" onSubmit={applyFilter}>
              <select
                className={selectClass}
                value={filterField}
                onChange={(event) => setFilterField(event.target.value)}
              >
                <option value="">Campo…</option>
                {popupFields.map((field) => (
                  <option key={field.name} value={field.name}>
                    {field.label}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  className={selectClass}
                  value={filterOp}
                  onChange={(event) => setFilterOp(event.target.value)}
                >
                  <option value="eq">igual</option>
                  <option value="contains">contiene</option>
                  <option value="gte">≥</option>
                  <option value="lte">≤</option>
                </select>
                <input
                  className={selectClass}
                  value={filterValue}
                  onChange={(event) => setFilterValue(event.target.value)}
                  placeholder="valor"
                />
              </div>
              <div className="flex gap-2">
                <Button size="sm" type="submit" className="flex-1">
                  Aplicar
                </Button>
                <Button
                  size="sm"
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setFilter(null)
                    setFilterValue('')
                    setAppliedField('')
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                </Button>
              </div>
            </form>
          </section>

          {!publicMode ? (
            <>
          <section className="border border-line bg-surface p-4">
            <h3 className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-600">
              <MousePointer2 className="h-4 w-4 text-gold" aria-hidden />
              Área de análisis
            </h3>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant={drawMode ? 'primary' : 'secondary'}
                onClick={() => setDrawMode((current) => !current)}
              >
                <Square className="h-3.5 w-3.5" aria-hidden />
                {drawMode ? 'Dibuja en el mapa…' : 'Dibujar rectángulo'}
              </Button>
              {area ? (
                <Button size="sm" variant="ghost" onClick={clearArea}>
                  Quitar área
                </Button>
              ) : null}
            </div>
            {areaResult ? (
              <p className="mt-2 text-xs text-navy-600">
                Área: {Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }).format(areaResult.area ?? 0)} m² · Perímetro:{' '}
                {Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }).format(areaResult.perimeter ?? 0)} m
              </p>
            ) : null}
            {withinResult ? (
              <p className="text-xs text-navy-600">Features dentro: {withinResult.count ?? 0}</p>
            ) : null}
            {withinResult?.items?.length ? (
              <div className="mt-2 max-h-40 overflow-auto text-xs">
                <table className="w-full text-left">
                  <tbody>
                    {withinResult.items.slice(0, 20).map((item) => (
                      <tr key={item.id} className="border-b border-navy-50">
                        <td className="py-1 font-mono text-[10px]">
                          {Object.values(item.attributes)[0]?.toString() ?? item.id.slice(0, 8)}
                        </td>
                        <td className="py-1 text-navy-500">
                          {Object.values(item.attributes).slice(1, 3).join(' · ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </section>

          <section className="border border-line bg-surface p-4">
            <h3 className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-600">Exportar capa</h3>
            <div className="flex flex-wrap gap-2">
              {['geojson', 'kml', 'shapefile'].map((format) => (
                <Button
                  key={format}
                  size="sm"
                  variant="secondary"
                  disabled={!primary}
                  onClick={() => void exportLayer(format)}
                >
                  {format === 'shapefile' ? 'SHP' : format.toUpperCase()}
                </Button>
              ))}
            </div>
          </section>

          <section className="border border-line bg-surface p-4">
            <h3 className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-600">
              <PenLine className="h-4 w-4 text-gold" aria-hidden />
              WMS externo
            </h3>
            <input
              className={selectClass}
              placeholder="https://servicio/wms"
              value={wmsUrl}
              onChange={(event) => setWmsUrl(event.target.value)}
            />
            {wmsOptions.length ? (
              <select
                className={`${selectClass} mt-2`}
                value={wmsLayer}
                onChange={(event) => setWmsLayer(event.target.value)}
              >
                {wmsOptions.map((option) => (
                  <option key={option.name} value={option.name}>
                    {option.title}
                  </option>
                ))}
              </select>
            ) : (
              <input
                className={`${selectClass} mt-2`}
                placeholder="nombre de capa"
                value={wmsLayer}
                onChange={(event) => setWmsLayer(event.target.value)}
              />
            )}
            {wmsPreview ? (
              <p className="mt-1 break-all text-[10px] text-navy-400">{wmsPreview}</p>
            ) : null}
            {wmsMessage ? <p className="mt-1 text-[10px] text-navy-500">{wmsMessage}</p> : null}
            <div className="mt-2 flex gap-2">
              <Button
                size="sm"
                variant="ghost"
                disabled={!wmsUrl || wmsLoading}
                onClick={() => void loadWmsCapabilities()}
              >
                {wmsLoading ? 'Leyendo…' : 'Leer capas'}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                className="flex-1"
                disabled={!wmsUrl || !wmsLayer}
                onClick={addWms}
              >
                {wmsAdded ? 'Agregar otra capa WMS' : 'Agregar WMS'}
              </Button>
            </div>
            <p className="mt-1 text-[10px] text-navy-400">
              El host debe estar en la allowlist del backend.
            </p>
          </section>
            </>
          ) : null}
        </aside>

        <div className="relative h-[70vh] overflow-hidden border border-line bg-ink-50">
          <div ref={containerRef} className="h-full w-full" />
          <MapChromeOverlay state={chrome} />
          <div className="absolute bottom-4 right-4 z-20 max-w-[270px] border border-line bg-surface/95 p-3 text-[11px]">
            <p className="mb-1 flex items-center gap-1 font-bold text-navy-900">
              <MapPin className="h-3.5 w-3.5 text-plaza-600" aria-hidden />
              Leyenda
            </p>
            {activeLayers.length > 0 ? (
              activeLayers.slice(0, 3).map((layer) => (
                <div key={layer.dataset_id} className="mb-1">
                  <p className="text-[10px] font-semibold text-navy-600">{layer.name}</p>
                  {layer.legend.slice(0, 5).map((entry) => (
                    <span key={`${layer.dataset_id}-${entry.label}`} className="flex items-center gap-1">
                      <span
                        className="inline-block h-2 w-2"
                        style={{ backgroundColor: entry.color }}
                      />
                      {entry.label}
                    </span>
                  ))}
                </div>
              ))
            ) : (
              <p className="text-[10px] text-ink-500">Sin capas activas.</p>
            )}
            <p className="mt-1 text-[9px] text-navy-400">
              {activeLayers.map((layer) => layer.attribution).join(' · ') || 'NEXO'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
