import { act, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MapWidget } from './MapWidget'
import type { MapWidgetPayload } from './spec'

interface FakeMapInstance {
  options: Record<string, unknown>
  sources: Record<string, unknown>
  layers: Record<string, unknown>[]
  fitBoundsArgs: unknown[] | null
  removed: boolean
  emit: (event: string) => void
}

const mocks = vi.hoisted(() => {
  const instances: FakeMapInstance[] = []
  class FakeMap implements FakeMapInstance {
    options: Record<string, unknown>
    sources: Record<string, unknown> = {}
    layers: Record<string, unknown>[] = []
    fitBoundsArgs: unknown[] | null = null
    removed = false
    private handlers: Record<string, Array<() => void>> = {}

    constructor(options: Record<string, unknown>) {
      this.options = options
      instances.push(this)
    }

    on(event: string, callback: () => void) {
      this.handlers[event] = [...(this.handlers[event] ?? []), callback]
    }

    addSource(id: string, spec: unknown) {
      this.sources[id] = spec
    }

    addLayer(layer: unknown) {
      this.layers.push(layer as Record<string, unknown>)
    }

    fitBounds(bounds: unknown, options: unknown) {
      this.fitBoundsArgs = [bounds, options]
    }

    getCanvas() {
      return document.createElement('canvas')
    }

    remove() {
      this.removed = true
    }

    emit(event: string) {
      for (const callback of this.handlers[event] ?? []) callback()
    }
  }
  return { instances, FakeMap }
})

vi.mock('maplibre-gl', () => ({
  default: { Map: mocks.FakeMap },
  Map: mocks.FakeMap,
  setWorkerUrl: vi.fn(),
}))

const PAYLOAD: MapWidgetPayload = {
  spec_version: 1,
  dataset: {
    id: 'ds-1',
    name: 'Habitantes',
    slug: 'habitantes',
    version: 2,
    geometry_role: 'polygon',
    attribution: 'CC BY 4.0',
  },
  tiles_url: '/api/v1/gis/datasets/ds-1/tiles/{z}/{x}/{y}',
  bbox: [-75, 4, -74, 5],
  view: {
    bbox: [-75, 4, -74, 5],
    basemap: 'osm',
    aspect: '16:9',
    legend: true,
  },
  analysis: {
    spec: { v: 1, kind: 'graduated', field: 'habitantes', method: 'quantile', classes: 2 },
    dataset: {
      id: 'ds-1',
      name: 'Habitantes',
      slug: 'habitantes',
      version: 2,
      geometry_role: 'polygon',
      bbox: [-75, 4, -74, 5],
      attribution: 'CC BY 4.0',
      visibility: 'public',
    },
    fields: [{ ref: 'habitantes', label: 'Habitantes', type: 'integer' }],
    stats: { count: 4, nulls: 0, min: 0, max: 100, mean: 50, stddev: 20 },
    histogram: { bin_count: 2, min: 0, max: 100, bins: [2, 2] },
    classification: {
      type: 'stepped',
      classes: [
        { index: 0, lower: null, upper: 50, count: 2, color: '#111111' },
        { index: 1, lower: 50, upper: null, count: 2, color: '#222222' },
      ],
      sampled: false,
    },
    no_data: { count: 0, color: '#9ca3af' },
    palette: { id: 'seq:blues', label: 'Azules', type: 'sequential', stops: [] },
    cached: false,
  },
}

describe('MapWidget', () => {
  it('muestra la descripción del analista junto a la leyenda', () => {
    mocks.instances.length = 0
    render(
      <MapWidget
        payload={PAYLOAD}
        title="Mapa de habitantes"
        description="La concentración al norte explica el crecimiento."
      />,
    )
    expect(
      screen.getByLabelText('Descripción del widget'),
    ).toHaveTextContent('La concentración al norte explica el crecimiento.')
    expect(screen.getByRole('img', { name: 'Norte' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Escala métrica' })).toBeInTheDocument()
  })

  it('crea un mapa no interactivo, fija el encuadre y muestra leyenda y atribución', () => {
    mocks.instances.length = 0
    render(<MapWidget payload={PAYLOAD} title="Mapa de habitantes" />)

    const map = mocks.instances[0]
    expect(map.options.interactive).toBe(false)
    expect(map.options.attributionControl).toBe(false)

    act(() => map.emit('load'))

    expect(map.sources['widget-ds-1']).toEqual({
      type: 'vector',
      tiles: ['/api/v1/gis/datasets/ds-1/tiles/{z}/{x}/{y}'],
      minzoom: 0,
      maxzoom: 20,
    })
    expect(map.layers.map((layer) => layer.id)).toEqual([
      'ds-1-theme-fill',
      'ds-1-theme-outline',
    ])
    expect(map.layers[0].source).toBe('widget-ds-1')
    expect(map.fitBoundsArgs?.[0]).toEqual([
      [-75, 4],
      [-74, 5],
    ])
    expect(screen.getByRole('img', { name: 'Mapa temático: Mapa de habitantes' })).toBeInTheDocument()
    expect(screen.getByText('Habitantes')).toBeInTheDocument()
    expect(screen.getByText('Sin dato (0)')).toBeInTheDocument()
    expect(screen.getByText(/OpenStreetMap contributors/)).toBeInTheDocument()
    expect(screen.getByText(/Habitantes v2/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /PNG/ })).toBeEnabled()
    expect(screen.getByRole('button', { name: /PDF/ })).toBeEnabled()
  })
})
