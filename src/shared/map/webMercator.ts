const EARTH_RADIUS_M = 6378137
const MAX_MERCATOR_LAT = 85.05112878

export function lngLatToMercator(lng: number, lat: number): { x: number; y: number } {
  const clampedLat = Math.max(-MAX_MERCATOR_LAT, Math.min(MAX_MERCATOR_LAT, lat))
  const x = (lng * Math.PI * EARTH_RADIUS_M) / 180
  const y =
    EARTH_RADIUS_M *
    Math.log(Math.tan(Math.PI / 4 + (clampedLat * Math.PI) / 360))
  return { x, y }
}

export function mercatorToLngLat(x: number, y: number): { lng: number; lat: number } {
  const lng = (x * 180) / (Math.PI * EARTH_RADIUS_M)
  const lat =
    (2 * Math.atan(Math.exp(y / EARTH_RADIUS_M)) - Math.PI / 2) *
    (180 / Math.PI)
  return { lng, lat }
}

export function formatMetricCoordinate(value: number): string {
  return new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }).format(value)
}
