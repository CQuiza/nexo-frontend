import type { MetricGridResult } from './metricGrid'
import type { ScaleBarData } from './scale'

export const GRID_MIN_M = 10
export const GRID_MAX_M = 100000
export const GRID_DEFAULT_M = 500

export function clampGridSpacing(value: number): number {
  if (!Number.isFinite(value)) return GRID_DEFAULT_M
  return Math.min(GRID_MAX_M, Math.max(GRID_MIN_M, value))
}

export function parseGridSpacing(raw: string | null | undefined): number {
  if (!raw) return GRID_DEFAULT_M
  const value = Number(raw)
  if (!Number.isFinite(value) || value < GRID_MIN_M || value > GRID_MAX_M) {
    return GRID_DEFAULT_M
  }
  return value
}

export interface MapChromeState {
  grid: MetricGridResult | null
  scale: ScaleBarData | null
  bearing: number
}

export const EMPTY_CHROME: MapChromeState = {
  grid: null,
  scale: null,
  bearing: 0,
}
