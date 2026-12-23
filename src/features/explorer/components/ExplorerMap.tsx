import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import { setWorkerUrl } from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import type { Map as MapLibreMap } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useAuth } from '@/features/auth/auth-context'
import type { GisLayer } from '@/features/gis/api'
import { MapChromeOverlay } from '@/shared/map/mapChrome'
import { useMapChrome } from '@/shared/map/useMapChrome'
import { OSM_STYLE, SATELLITE_STYLE } from '../baseStyle'
import { thematicLayers, tileUrlWithFilters } from '../expressions'
import type { ExplorerAnalysis } from '../spec'
import type { SelectedFeature } from './SelectionPanel'

setWorkerUrl(maplibreWorkerUrl)

type BBox = [number, number, number, number]

export interface ExplorerMapProps {
  layers: GisLayer[]
  targetId: string | null
  analysis: ExplorerAnalysis | null
  filters: string[]
  basemap: 'osm' | 'satellite'
  initialView: [number, number, number] | null
  focusBbox: BBox | null
  tilesUrlOverride?: string | null
  gridSpacingM?: number
  onViewChange: (view: [number, number, number]) => void
  onBoundsChange?: (bbox: BBox) => void
  onSelectFeature?: (feature: SelectedFeature | null, additive: boolean) => void
}

export function ExplorerMap({
  layers,
  targetId,
  analysis,
  filters,
  basemap,
  initialView,
  focusBbox,
  tilesUrlOverride = null,
  gridSpacingM = 500,
  onViewChange,
  onBoundsChange,
  onSelectFeature,
}: ExplorerMapProps) {
  const auth = useAuth()
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const trackedLayersRef = useRef<string[]>([])
  const trackedSourcesRef = useRef<string[]>([])
  const appliedBasemapRef = useRef<'osm' | 'satellite' | null>(null)
  const skipInitialFitRef = useRef(Boolean(initialView))
  const fittedTargetRef = useRef<string | null>(null)
  const targetLayerIdsRef = useRef<string[]>([])
  const tokenRef = useRef<string | null>(null)
  tokenRef.current = auth.accessToken
  const onViewChangeRef = useRef(onViewChange)
  onViewChangeRef.current = onViewChange
  const onBoundsChangeRef = useRef(onBoundsChange)
  onBoundsChangeRef.current = onBoundsChange
  const onSelectFeatureRef = useRef(onSelectFeature)
  onSelectFeatureRef.current = onSelectFeature
  const [ready, setReady] = useState(false)
  const [styleVersion, setStyleVersion] = useState(0)
  const [mapError, setMapError] = useState<string | null>(null)
  const basemapRequestRef = useRef(0)
  const initialRef = useRef({ basemap, initialView })
  const chrome = useMapChrome(ready ? mapRef.current : null, {
    gridSpacingM,
    readyKey: `${ready}-${styleVersion}`,
  })

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const { basemap: startBasemap, initialView: startView } = initialRef.current
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: startBasemap === 'osm' ? OSM_STYLE : SATELLITE_STYLE,
      center: startView ? [startView[0], startView[1]] : [-74.1, 4.6],
      zoom: startView ? startView[2] : 5,
      canvasContextAttributes: { preserveDrawingBuffer: true },
      transformRequest: (url) => {
        if (url.includes('/api/v1/explorer/') && tokenRef.current) {
          return { url, headers: { Authorization: `Bearer ${tokenRef.current}` } }
        }
        if (url.includes('/api/v1/explorer/')) {
          const impersonation = window.sessionStorage.getItem('nexo.impersonation_token')
          if (impersonation) {
            return { url, headers: { 'X-Impersonation-Token': impersonation } }
          }
        }
        return { url }
      },
    })
    appliedBasemapRef.current = startBasemap
    map.addControl(new maplibregl.NavigationControl(), 'top-right')
    // Shift queda reservado para la selección múltiple: MapLibre suprime el
    // evento click cuando el BoxZoomHandler está activo con Shift.
    map.boxZoom.disable()
    map.on('load', () => setReady(true))
    map.on('moveend', () => {
      const center = map.getCenter()
      onViewChangeRef.current([center.lng, center.lat, map.getZoom()])
      const bounds = map.getBounds()
      onBoundsChangeRef.current?.([
        bounds.getWest(),
        bounds.getSouth(),
        bounds.getEast(),
        bounds.getNorth(),
      ])
    })
    map.on('click', (event) => {
      const original = event.originalEvent as MouseEvent | undefined
      const additive = Boolean(original?.shiftKey)
      const layerIds = targetLayerIdsRef.current
      if (!layerIds.length) return
      const feature = map.queryRenderedFeatures(event.point, { layers: layerIds })[0]
      if (!feature) {
        onSelectFeatureRef.current?.(null, additive)
        return
      }
      const properties = Object.fromEntries(
        Object.entries(feature.properties ?? {}),
      ) as Record<string, unknown>
      const id = String(
        properties.__id ??
          feature.id ??
          `${event.lngLat.lng.toFixed(5)},${event.lngLat.lat.toFixed(5)}`,
      )
      onSelectFeatureRef.current?.({ id, properties }, additive)
    })
    map.on('error', (event) => {
      const sourceId = (event as { sourceId?: string }).sourceId
      if (sourceId?.startsWith('explorer-src-')) {
        setMapError('No se pudo cargar una tesela del tema. Revisa la capa o reintenta.')
      }
    })
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map || appliedBasemapRef.current === basemap) return
    appliedBasemapRef.current = basemap
    setReady(false)
    for (const layerId of trackedLayersRef.current) {
      if (map.getLayer(layerId)) map.removeLayer(layerId)
    }
    for (const sourceId of trackedSourcesRef.current) {
      if (map.getSource(sourceId)) map.removeSource(sourceId)
    }
    trackedLayersRef.current = []
    trackedSourcesRef.current = []
    targetLayerIdsRef.current = []
    const requestId = ++basemapRequestRef.current
    map.setStyle(basemap === 'osm' ? OSM_STYLE : SATELLITE_STYLE, { diff: false })
    map.once('style.load', () => {
      if (basemapRequestRef.current !== requestId) return
      trackedLayersRef.current = []
      trackedSourcesRef.current = []
      setReady(true)
      setStyleVersion((version) => version + 1)
    })
  }, [basemap])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    for (const layerId of trackedLayersRef.current) {
      if (map.getLayer(layerId)) map.removeLayer(layerId)
    }
    for (const sourceId of trackedSourcesRef.current) {
      if (map.getSource(sourceId)) map.removeSource(sourceId)
    }
    trackedLayersRef.current = []
    trackedSourcesRef.current = []
    targetLayerIdsRef.current = []

    for (const layer of layers) {
      const isTarget = layer.dataset_id === targetId
      const sourceId = `explorer-src-${layer.dataset_id}`
      if (!map.getSource(sourceId)) {
        const tiles =
          isTarget && analysis
            ? (tilesUrlOverride ?? tileUrlWithFilters(layer.tiles_url, filters))
            : layer.tiles_url
        map.addSource(sourceId, {
          type: 'vector',
          tiles: [tiles],
          minzoom: 0,
          maxzoom: 20,
        })
        trackedSourcesRef.current.push(sourceId)
      }
      const specs =
        isTarget && analysis
          ? thematicLayers(
              analysis,
              sourceId,
              layer.dataset_id,
              analysis.spec.opacity ?? 0.8,
            )
          : layer.layers.map((spec, index) => {
              const style: Record<string, unknown> = {
                ...(spec as Record<string, unknown>),
                id: `explorer-${layer.dataset_id}-${index}`,
                source: sourceId,
                'source-layer':
                  (spec as Record<string, unknown>)['source-layer'] ?? 'layer',
              }
              const paint: Record<string, unknown> = {
                ...((style.paint as Record<string, unknown> | undefined) ?? {}),
              }
              for (const key of ['fill-opacity', 'line-opacity', 'circle-opacity']) {
                if (key in paint) paint[key] = layer.opacity
              }
              style.paint = paint
              return style
            })
      for (const spec of specs) {
        const layerId = spec.id as string
        if (map.getLayer(layerId)) map.removeLayer(layerId)
        map.addLayer(spec as never)
        trackedLayersRef.current.push(layerId)
        if (isTarget && analysis && !layerId.endsWith('-outline')) {
          targetLayerIdsRef.current.push(layerId)
        }
      }
    }
  }, [layers, targetId, analysis, filters, ready, tilesUrlOverride, styleVersion])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready || !targetId || !focusBbox) return
    if (fittedTargetRef.current === targetId) return
    fittedTargetRef.current = targetId
    if (skipInitialFitRef.current) {
      skipInitialFitRef.current = false
      return
    }
    const [minx, miny, maxx, maxy] = focusBbox
    map.fitBounds(
      [
        [minx, miny],
        [maxx, maxy],
      ],
      { padding: 60, maxZoom: 15, duration: 500 },
    )
  }, [ready, targetId, focusBbox])

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />
      <MapChromeOverlay state={chrome} />
      {mapError ? (
        <div
          role="alert"
          className="absolute left-16 top-3 max-w-xs border border-danger/30 bg-surface/95 p-2 text-[11px] text-danger"
        >
          {mapError}
        </div>
      ) : null}
    </div>
  )
}
