import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl'
import {
  formatMetricCoordinate,
  lngLatToMercator,
  mercatorToLngLat,
} from './webMercator'

export const METRIC_GRID_SOURCE = 'nexo-metric-grid'
export const METRIC_GRID_LAYER = 'nexo-metric-grid-lines'
const BASE_LAYER_IDS = new Set(['background', 'osm', 'satellite'])
const MIN_GRID_PX = 6
const MIN_LABEL_PX = 68
const MAX_LINES = 180

export interface MetricGridLabel {
  value: number
  label: string
  positionPx: number
}

export interface MetricGridLabels {
  x: MetricGridLabel[]
  y: MetricGridLabel[]
}

export interface MetricGridResult {
  geojson: {
    type: 'FeatureCollection'
    features: {
      type: 'Feature'
      properties: Record<string, never>
      geometry: { type: 'LineString'; coordinates: number[][] }
    }[]
  }
  labels: MetricGridLabels
  effectiveSpacingM: number
  width: number
  height: number
}

function stretchEffectiveSpacing(
  requested: number,
  minPx: number,
  pxAtRequested: number,
): number {
  let effective = Math.max(1, requested)
  let requestedPx = pxAtRequested
  let guard = 0
  while (requestedPx < minPx && guard < 30) {
    effective *= 2
    requestedPx *= 2
    guard += 1
  }
  return effective
}

export function computeMetricGrid(
  map: MapLibreMap,
  requestedSpacingM: number,
): MetricGridResult {
  const container = map.getContainer()
  const width = Math.max(1, container.clientWidth || 0)
  const height = Math.max(1, container.clientHeight || 0)
  const bounds = map.getBounds()
  const sw = lngLatToMercator(bounds.getWest(), bounds.getSouth())
  const ne = lngLatToMercator(bounds.getEast(), bounds.getNorth())
  const minX = Math.min(sw.x, ne.x)
  const maxX = Math.max(sw.x, ne.x)
  const minY = Math.min(sw.y, ne.y)
  const maxY = Math.max(sw.y, ne.y)
  const spanX = Math.max(1, maxX - minX)
  const spanY = Math.max(1, maxY - minY)
  const mppX = spanX / width
  const centerMercator = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 }
  const center = mercatorToLngLat(centerMercator.x, centerMercator.y)
  const requested = Number.isFinite(requestedSpacingM) && requestedSpacingM > 0
    ? requestedSpacingM
    : 500

  let effective = stretchEffectiveSpacing(
    requested,
    MIN_GRID_PX,
    requested / Math.max(0.000001, mppX),
  )
  let guard = 0
  while (
    (spanX / effective > MAX_LINES || spanY / effective > MAX_LINES) &&
    guard < 30
  ) {
    effective *= 2
    guard += 1
  }

  const spacingPx = effective / Math.max(0.000001, mppX)
  const labelStride = Math.max(1, Math.ceil(MIN_LABEL_PX / Math.max(1, spacingPx)))
  const startXIndex = Math.floor(minX / effective)
  const endXIndex = Math.ceil(maxX / effective)
  const startYIndex = Math.floor(minY / effective)
  const endYIndex = Math.ceil(maxY / effective)

  const features: MetricGridResult['geojson']['features'] = []
  const xLabels: MetricGridLabel[] = []
  const yLabels: MetricGridLabel[] = []
  const south = mercatorToLngLat(minX, minY).lat
  const north = mercatorToLngLat(minX, maxY).lat
  const west = mercatorToLngLat(minX, minY).lng
  const east = mercatorToLngLat(maxX, minY).lng

  for (let index = startXIndex; index <= endXIndex; index += 1) {
    const mercX = index * effective
    const { lng } = mercatorToLngLat(mercX, centerMercator.y)
    features.push({
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'LineString',
        coordinates: [
          [lng, south],
          [lng, north],
        ],
      },
    })
    if (Math.abs(index) % labelStride === 0) {
      const projected = map.project([lng, center.lat])
      if (projected.x >= 4 && projected.x <= width - 4) {
        xLabels.push({
          value: mercX,
          label: formatMetricCoordinate(mercX),
          positionPx: projected.x,
        })
      }
    }
  }

  for (let index = startYIndex; index <= endYIndex; index += 1) {
    const mercY = index * effective
    const { lat } = mercatorToLngLat(centerMercator.x, mercY)
    features.push({
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'LineString',
        coordinates: [
          [west, lat],
          [east, lat],
        ],
      },
    })
    if (Math.abs(index) % labelStride === 0) {
      const projected = map.project([center.lng, lat])
      if (projected.y >= 18 && projected.y <= height - 8) {
        yLabels.push({
          value: mercY,
          label: formatMetricCoordinate(mercY),
          positionPx: projected.y,
        })
      }
    }
  }

  return {
    geojson: { type: 'FeatureCollection', features },
    labels: { x: xLabels, y: yLabels },
    effectiveSpacingM: effective,
    width,
    height,
  }
}

export function ensureMetricGridLayer(
  map: MapLibreMap,
  result: MetricGridResult,
): void {
  const source = map.getSource(METRIC_GRID_SOURCE) as GeoJSONSource | undefined
  if (source) {
    source.setData(result.geojson)
  } else {
    map.addSource(METRIC_GRID_SOURCE, {
      type: 'geojson',
      data: result.geojson,
    })
  }
  if (!map.getLayer(METRIC_GRID_LAYER)) {
    const layers = map.getStyle()?.layers ?? []
    const beforeLayer = layers.find(
      (layer) => !BASE_LAYER_IDS.has(layer.id) && layer.id !== METRIC_GRID_LAYER,
    )?.id
    const layer = {
      id: METRIC_GRID_LAYER,
      type: 'line' as const,
      source: METRIC_GRID_SOURCE,
      paint: {
        'line-color': '#1f2937',
        'line-opacity': 0.45,
        'line-width': 0.75,
        'line-dasharray': [2, 2],
      },
    }
    if (beforeLayer) {
      map.addLayer(layer, beforeLayer)
    } else {
      map.addLayer(layer)
    }
  }
}
