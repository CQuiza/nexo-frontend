import type { Map as MapLibreMap } from 'maplibre-gl'

const EARTH_RADIUS_M = 6378137

export interface ScaleBarData {
  label: string
  widthPx: number
}

function haversineMeters(
  a: { lng: number; lat: number },
  b: { lng: number; lat: number },
): number {
  const toRad = Math.PI / 180
  const dLat = (b.lat - a.lat) * toRad
  const dLng = (b.lng - a.lng) * toRad
  const lat1 = a.lat * toRad
  const lat2 = b.lat * toRad
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)))
}

function niceDistance(maxMeters: number): number {
  if (!Number.isFinite(maxMeters) || maxMeters <= 0) return 1
  const exponent = Math.floor(Math.log10(maxMeters))
  const base = 10 ** exponent
  const fraction = maxMeters / base
  const nice =
    fraction >= 5 ? 5 : fraction >= 2 ? 2 : 1
  return nice * base
}

export function formatScaleLabel(meters: number): string {
  if (meters >= 1000) {
    const km = meters / 1000
    return `${Number.isInteger(km) ? km : km.toFixed(1)} km`
  }
  return `${Math.round(meters)} m`
}

export function computeScaleBar(
  map: MapLibreMap,
  maxWidthPx = 110,
): ScaleBarData {
  const container = map.getContainer()
  const width = container.clientWidth || 0
  const height = container.clientHeight || 0
  if (width <= 0 || height <= 0) {
    return { label: '', widthPx: 0 }
  }
  const target = Math.min(maxWidthPx, Math.max(40, width / 4))
  const startX = Math.max(8, width * 0.05)
  const y = height / 2
  const a = map.unproject([startX, y])
  const b = map.unproject([startX + target, y])
  const metersPerTarget = haversineMeters(a, b)
  if (!Number.isFinite(metersPerTarget) || metersPerTarget <= 0) {
    return { label: '', widthPx: 0 }
  }
  const distance = niceDistance(metersPerTarget)
  const widthPx = Math.max(18, Math.min(target, (target * distance) / metersPerTarget))
  return { label: formatScaleLabel(distance), widthPx }
}
