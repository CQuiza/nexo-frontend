import { useEffect, useState } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import {
  EMPTY_CHROME,
  GRID_DEFAULT_M,
  clampGridSpacing,
  type MapChromeState,
} from './mapChromeConfig'
import {
  computeMetricGrid,
  ensureMetricGridLayer,
  type MetricGridResult,
} from './metricGrid'
import { computeScaleBar, type ScaleBarData } from './scale'

export interface UseMapChromeOptions {
  gridSpacingM?: number
  readyKey?: string | number
}

function canComputeGrid(map: MapLibreMap): boolean {
  return (
    typeof map.getBounds === 'function' &&
    typeof map.getContainer === 'function' &&
    typeof map.project === 'function'
  )
}

function canEnsureGridLayer(map: MapLibreMap): boolean {
  return (
    typeof map.getSource === 'function' &&
    typeof map.addSource === 'function' &&
    typeof map.addLayer === 'function' &&
    typeof map.getLayer === 'function' &&
    typeof map.getStyle === 'function'
  )
}

function canComputeScale(map: MapLibreMap): boolean {
  return (
    typeof map.getContainer === 'function' &&
    typeof map.unproject === 'function'
  )
}

export function useMapChrome(
  map: MapLibreMap | null,
  { gridSpacingM = GRID_DEFAULT_M, readyKey = 0 }: UseMapChromeOptions = {},
): MapChromeState {
  const [state, setState] = useState<MapChromeState>(EMPTY_CHROME)
  const spacing = clampGridSpacing(gridSpacingM)

  useEffect(() => {
    if (!map) {
      setState(EMPTY_CHROME)
      return
    }

    let cancelled = false
    let frame: number | null = null
    let timer: ReturnType<typeof setTimeout> | null = null
    const gridReady = canComputeGrid(map)
    const layerReady = canEnsureGridLayer(map)
    const scaleReady = canComputeScale(map)
    const bearingReady = typeof map.getBearing === 'function'

    const update = () => {
      if (cancelled) return
      let grid: MetricGridResult | null = null
      let scale: ScaleBarData | null = null
      let bearing = 0
      if (gridReady) {
        try {
          grid = computeMetricGrid(map, spacing)
        } catch {
          grid = null
        }
        if (grid && layerReady) {
          try {
            ensureMetricGridLayer(map, grid)
          } catch {
            // La grilla sigue disponible como etiquetas aunque el estilo no esté listo.
          }
        }
      }
      if (scaleReady) {
        try {
          scale = computeScaleBar(map)
        } catch {
          scale = null
        }
      }
      if (bearingReady) {
        try {
          bearing = map.getBearing()
        } catch {
          bearing = 0
        }
      }
      setState((current) => {
        if (
          current.grid === grid &&
          current.scale?.label === scale?.label &&
          current.scale?.widthPx === scale?.widthPx &&
          current.bearing === bearing
        ) {
          return current
        }
        return { grid, scale, bearing }
      })
    }

    const schedule = () => {
      if (cancelled) return
      if (typeof requestAnimationFrame === 'function') {
        if (frame !== null) return
        frame = requestAnimationFrame(() => {
          frame = null
          update()
        })
      } else {
        if (timer !== null) return
        timer = setTimeout(() => {
          timer = null
          update()
        }, 16)
      }
    }

    update()
    const events = ['move', 'zoom', 'rotate', 'resize', 'style.load'] as const
    for (const event of events) {
      if (typeof map.on === 'function') map.on(event, schedule)
    }

    return () => {
      cancelled = true
      if (frame !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(frame)
      }
      if (timer !== null) clearTimeout(timer)
      if (typeof map.off === 'function') {
        for (const event of events) map.off(event, schedule)
      }
    }
  }, [map, spacing, readyKey])

  return state
}
