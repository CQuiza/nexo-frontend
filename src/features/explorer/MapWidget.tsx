import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import { setWorkerUrl } from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import type { Map as MapLibreMap } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Download, Printer } from 'lucide-react'
import { Button } from '@/shared/ui/Button'
import { MapChromeOverlay } from '@/shared/map/mapChrome'
import { useMapChrome } from '@/shared/map/useMapChrome'
import { BASE_ATTRIBUTION, OSM_STYLE, SATELLITE_STYLE } from './baseStyle'
import { Legend } from './components/Legend'
import { thematicLayers } from './expressions'
import { downloadMapPdf, downloadMapPng } from './mapExport'
import type { MapWidgetPayload } from './spec'

setWorkerUrl(maplibreWorkerUrl)

function aspectRatio(view: MapWidgetPayload['view']): string {
  if (view.aspect === '4:3') return '4 / 3'
  if (view.aspect === '16:9') return '16 / 9'
  const [minx, miny, maxx, maxy] = view.bbox
  const middleLat = ((miny + maxy) / 2) * (Math.PI / 180)
  const ratio =
    ((maxx - minx) * Math.cos(middleLat)) / Math.max(0.0001, maxy - miny)
  return String(Math.min(2.4, Math.max(0.9, ratio)))
}

export function MapWidget({
  payload,
  title = 'Mapa temático',
  description = '',
  compact = false,
}: {
  payload: MapWidgetPayload
  title?: string
  description?: string
  compact?: boolean
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const chrome = useMapChrome(ready ? mapRef.current : null, {
    gridSpacingM: payload.view.grid_m ?? 500,
    readyKey: ready ? 'ready' : 'loading',
  })

  useEffect(() => {
    if (!containerRef.current) return
    setReady(false)
    setError(null)
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: payload.view.basemap === 'satellite' ? SATELLITE_STYLE : OSM_STYLE,
      interactive: false,
      attributionControl: false,
      canvasContextAttributes: { preserveDrawingBuffer: true },
    })
    mapRef.current = map
    map.on('load', () => {
      const sourceId = `widget-${payload.dataset.id}`
      map.addSource(sourceId, {
        type: 'vector',
        tiles: [payload.tiles_url],
        minzoom: 0,
        maxzoom: 20,
      })
      const layers = thematicLayers(
        payload.analysis,
        sourceId,
        payload.dataset.id,
        payload.analysis.spec.opacity ?? 0.8,
      )
      for (const layer of layers) {
        map.addLayer(layer as never)
      }
      const [minx, miny, maxx, maxy] = payload.view.bbox
      map.fitBounds(
        [
          [minx, miny],
          [maxx, maxy],
        ],
        { padding: 14, duration: 0, maxZoom: 16 },
      )
      setReady(true)
    })
    map.on('error', (event) => {
      const sourceId = (event as { sourceId?: string }).sourceId
      if (sourceId?.startsWith('widget-')) {
        setError('No se pudo cargar el mapa temático.')
      }
    })
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [payload])

  function handlePng() {
    const canvas = mapRef.current?.getCanvas()
    if (!canvas) return
    downloadMapPng(canvas, payload, title, {
      description,
      chrome,
    })
  }

  function handlePdf() {
    const canvas = mapRef.current?.getCanvas()
    if (!canvas) return
    void downloadMapPdf(canvas, payload, title, {
      description,
      chrome,
    }).catch(() => {
      setError('No se pudo generar el PDF.')
    })
  }

  return (
    <div className="space-y-2">
      <div
        className="relative w-full overflow-hidden border border-line bg-ink-50"
        style={{ aspectRatio: aspectRatio(payload.view) }}
      >
        <div
          ref={containerRef}
          className="h-full w-full"
          role="img"
          aria-label={`Mapa temático: ${title}`}
        />
        <MapChromeOverlay state={chrome} />
        {error ? (
          <div
            role="alert"
            className="absolute inset-x-2 bottom-2 z-20 border border-danger/30 bg-surface/95 p-2 text-[11px] text-danger"
          >
            {error}
          </div>
        ) : null}
      </div>
      <div className="grid gap-3 md:grid-cols-[minmax(200px,270px)_minmax(0,1fr)_auto] md:items-start">
        <div className="min-w-0">
          <Legend analysis={payload.analysis} />
        </div>
        <div className="min-w-0 self-stretch">
          {description.trim() ? (
            <p
              aria-label="Descripción del widget"
              data-testid="widget-description"
              className="whitespace-pre-line border border-line-soft bg-canvas/60 p-2.5 text-[12px] leading-relaxed text-ink-600"
            >
              {description.trim()}
            </p>
          ) : null}
        </div>
        <div className="flex flex-col items-start gap-1 md:items-end">
          {!compact ? (
            <div className="flex gap-1.5">
              <Button size="sm" variant="secondary" disabled={!ready} onClick={handlePng}>
                <Download className="h-3.5 w-3.5" aria-hidden />
                PNG
              </Button>
              <Button size="sm" variant="secondary" disabled={!ready} onClick={handlePdf}>
                <Printer className="h-3.5 w-3.5" aria-hidden />
                PDF
              </Button>
            </div>
          ) : null}
          <p className="max-w-[240px] text-left text-[9px] text-ink-400 md:text-right">
            {BASE_ATTRIBUTION[payload.view.basemap]} ·{' '}
            {payload.dataset.name} v{payload.dataset.version}
          </p>
        </div>
      </div>
    </div>
  )
}
