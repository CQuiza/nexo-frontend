import { describe, expect, it } from 'vitest'
import { computeMetricGrid } from './metricGrid'
import { formatScaleLabel } from './scale'
import { parseGridSpacing, clampGridSpacing } from './mapChromeConfig'

function fakeMap() {
  const box = { west: -74.2, south: 4.5, east: -74.0, north: 4.7 }
  return {
    getContainer: () => ({ clientWidth: 800, clientHeight: 600 }),
    getBounds: () => ({
      getWest: () => box.west,
      getSouth: () => box.south,
      getEast: () => box.east,
      getNorth: () => box.north,
    }),
    project: ([lng, lat]: [number, number]) => ({
      x: ((lng - box.west) / (box.east - box.west)) * 800,
      y: ((box.north - lat) / (box.north - box.south)) * 600,
    }),
  }
}

describe('grilla métrica configurable', () => {
  it('genera líneas cada 500 m por defecto con etiquetas en los bordes', () => {
    const grid = computeMetricGrid(fakeMap() as never, 500)
    expect(grid.effectiveSpacingM).toBe(500)
    expect(grid.geojson.features.length).toBeGreaterThan(10)
    expect(grid.labels.x.length).toBeGreaterThan(0)
    expect(grid.labels.y.length).toBeGreaterThan(0)
    expect(grid.labels.x[0].label).toMatch(/^[0-9.,-]+$/)
  })

  it('aumenta el paso efectivo cuando las líneas serían demasiado densas', () => {
    const grid = computeMetricGrid(fakeMap() as never, 10)
    expect(grid.effectiveSpacingM).toBeGreaterThan(10)
    expect(grid.geojson.features.length).toBeLessThan(180 * 2)
  })

  it('valida y limita la distancia de grilla', () => {
    expect(parseGridSpacing('1000')).toBe(1000)
    expect(parseGridSpacing('5')).toBe(500)
    expect(parseGridSpacing('200000')).toBe(500)
    expect(parseGridSpacing(null)).toBe(500)
    expect(clampGridSpacing(0)).toBe(10)
    expect(clampGridSpacing(200000)).toBe(100000)
  })

  it('formatea la escala solo en unidades métricas', () => {
    expect(formatScaleLabel(500)).toBe('500 m')
    expect(formatScaleLabel(1000)).toBe('1 km')
    expect(formatScaleLabel(1500)).toBe('1.5 km')
  })
})
