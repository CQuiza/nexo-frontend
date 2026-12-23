import { describe, expect, it } from 'vitest'
import { buildLegendData } from './mapExport'
import type { ExplorerAnalysis } from './spec'

function baseAnalysis(overrides: Partial<ExplorerAnalysis>): ExplorerAnalysis {
  return {
    spec: { v: 1, kind: 'graduated', field: 'habitantes', method: 'quantile' },
    dataset: {
      id: 'ds-1',
      name: 'Dataset',
      slug: 'dataset',
      version: 1,
      geometry_role: 'polygon',
      bbox: null,
      attribution: 'CC BY 4.0',
      visibility: 'public',
    },
    fields: [{ ref: 'habitantes', label: 'Habitantes', type: 'integer' }],
    stats: { count: 4, nulls: 2, min: 0, max: 100, mean: 50, stddev: 20 },
    histogram: null,
    classification: {
      type: 'stepped',
      classes: [
        { index: 0, lower: null, upper: 50, count: 2, color: '#111111' },
        { index: 1, lower: 50, upper: null, count: 2, color: '#222222' },
      ],
      sampled: true,
    },
    no_data: { count: 2, color: '#9ca3af' },
    palette: { id: 'seq:blues', label: 'Azules', type: 'sequential', stops: [] },
    cached: false,
    ...overrides,
  }
}

describe('buildLegendData', () => {
  it('genera entradas de clases graduadas con rangos y conteos', () => {
    const legend = buildLegendData(baseAnalysis({}))
    expect(legend.kind).toBe('stepped')
    expect(legend.title).toBe('Habitantes')
    expect(legend.entries).toEqual([
      { color: '#111111', text: '< 50 (2)' },
      { color: '#222222', text: '≥ 50 (2)' },
    ])
    expect(legend.noData).toBe('Sin dato (2)')
    expect(legend.note).toContain('muestra determinista')
  })

  it('genera gradiente continuo con min/max', () => {
    const legend = buildLegendData(
      baseAnalysis({
        classification: {
          type: 'continuous',
          min: 0,
          max: 100,
          stops: [
            { offset: 0, color: '#ffffff' },
            { offset: 1, color: '#000000' },
          ],
          sampled: false,
        },
      }),
    )
    expect(legend.kind).toBe('continuous')
    expect(legend.entries).toEqual([])
    expect(legend.gradient).toEqual({
      stops: [
        { offset: 0, color: '#ffffff' },
        { offset: 1, color: '#000000' },
      ],
      min: 0,
      max: 100,
    })
    expect(legend.note).toBeNull()
  })

  it('genera categorías con color y conteo', () => {
    const legend = buildLegendData(
      baseAnalysis({
        classification: {
          type: 'categorical',
          categories: [
            { value: 'urbano', label: 'urbano', count: 3, color: '#aaaaaa' },
            { value: 'rural', label: 'rural', count: 1, color: '#bbbbbb' },
          ],
          sampled: false,
        },
      }),
    )
    expect(legend.kind).toBe('categorical')
    expect(legend.entries).toEqual([
      { color: '#aaaaaa', text: 'urbano (3)' },
      { color: '#bbbbbb', text: 'rural (1)' },
    ])
  })
})
