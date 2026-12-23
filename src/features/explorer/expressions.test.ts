import { describe, expect, it } from 'vitest'
import {
  paintExpression,
  thematicLayers,
  tileUrlWithFilters,
} from './expressions'
import { NO_DATA_COLOR, type ExplorerAnalysis } from './spec'

function baseAnalysis(overrides: Partial<ExplorerAnalysis>): ExplorerAnalysis {
  return {
    spec: { v: 1, kind: 'graduated', field: 'habitantes', method: 'quantile', classes: 2 },
    dataset: {
      id: 'ds-1',
      name: 'Dataset',
      slug: 'dataset',
      version: 1,
      geometry_role: 'polygon',
      bbox: [-75, 4, -74, 5],
      attribution: 'CC BY 4.0',
      visibility: 'internal',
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
    no_data: { count: 0, color: NO_DATA_COLOR },
    palette: { id: 'seq:blues', label: 'Azules', type: 'sequential', stops: [] },
    cached: false,
    ...overrides,
  }
}

describe('expresiones temáticas MapLibre', () => {
  it('construye una expresión step para clases graduadas', () => {
    const expression = paintExpression(baseAnalysis({}))
    expect(expression).toEqual([
      'case',
      ['has', 'habitantes'],
      ['step', ['to-number', ['get', 'habitantes'], 0], '#111111', 50, '#222222'],
      NO_DATA_COLOR,
    ])
  })

  it('construye una interpolación para gradiente continuo', () => {
    const analysis = baseAnalysis({
      spec: { v: 1, kind: 'graduated', field: 'habitantes', method: 'continuous' },
      classification: {
        type: 'continuous',
        min: 0,
        max: 100,
        stops: [
          { offset: 0, color: '#ffffff' },
          { offset: 1, color: '#0000ff' },
        ],
        sampled: false,
      },
    })
    expect(paintExpression(analysis)).toEqual([
      'case',
      ['has', 'habitantes'],
      [
        'interpolate',
        ['linear'],
        ['to-number', ['get', 'habitantes'], 0],
        0,
        '#ffffff',
        100,
        '#0000ff',
      ],
      NO_DATA_COLOR,
    ])
  })

  it('construye una expresión match para categorías', () => {
    const analysis = baseAnalysis({
      spec: { v: 1, kind: 'categorical', field: 'categoria' },
      classification: {
        type: 'categorical',
        categories: [
          { value: 'urbano', label: 'urbano', count: 2, color: '#aaaaaa' },
          { value: 'rural', label: 'rural', count: 2, color: '#bbbbbb' },
        ],
        sampled: false,
      },
    })
    expect(paintExpression(analysis)).toEqual([
      'case',
      ['has', 'categoria'],
      ['match', ['to-string', ['get', 'categoria']], 'urbano', '#aaaaaa', 'rural', '#bbbbbb', NO_DATA_COLOR],
      NO_DATA_COLOR,
    ])
  })

  it('crea capas de relleno y contorno para polígonos y círculos para puntos', () => {
    const polygonLayers = thematicLayers(baseAnalysis({}), 'src-1', 'ds-1', 0.7)
    expect(polygonLayers.map((layer) => layer.id)).toEqual([
      'ds-1-theme-fill',
      'ds-1-theme-outline',
    ])
    expect(polygonLayers[0].source).toBe('src-1')
    expect((polygonLayers[0].paint as Record<string, unknown>)['fill-opacity']).toBe(0.7)

    const pointAnalysis = baseAnalysis({
      dataset: { ...baseAnalysis({}).dataset, geometry_role: 'point' },
    })
    const pointLayers = thematicLayers(pointAnalysis, 'src-2', 'ds-2', 0.9)
    expect(pointLayers).toHaveLength(1)
    expect(pointLayers[0]).toMatchObject({ id: 'ds-2-theme-points', type: 'circle' })
  })

  it('añade filtros a la URL de teselas', () => {
    expect(tileUrlWithFilters('/api/v1/gis/datasets/1/tiles/{z}/{x}/{y}', [])).toBe(
      '/api/v1/gis/datasets/1/tiles/{z}/{x}/{y}',
    )
    expect(
      tileUrlWithFilters('/api/v1/gis/datasets/1/tiles/{z}/{x}/{y}?token=abc', [
        'categoria:eq:urbano',
        'habitantes:gte:10',
      ]),
    ).toBe(
      '/api/v1/gis/datasets/1/tiles/{z}/{x}/{y}?token=abc&filter=categoria%3Aeq%3Aurbano&filter=habitantes%3Agte%3A10',
    )
  })
})

describe('expresiones temáticas avanzadas', () => {
  const base = baseAnalysis({})

  it('construye expresión bivariada con dos propiedades y matriz de color', () => {
    const analysis: ExplorerAnalysis = {
      ...base,
      spec: {
        v: 1,
        kind: 'bivariate',
        field_x: 'casos',
        field_y: { k: 'ratio', a: 'casos', b: 'poblacion' },
        classes: 2,
        palette: 'biv:blue_red',
      },
      resolved: [
        { slot: 'field_x', ref: 'casos', label: 'Casos', type: 'integer', property: 'casos' },
        {
          slot: 'field_y',
          ref: 'ratio(casos,poblacion)',
          label: 'Casos / Población',
          type: 'number',
          property: '__d0',
        },
      ],
      classification: {
        type: 'bivariate',
        x: {
          classes: [
            { index: 0, lower: null, upper: 20, count: 1, color: '#111111' },
            { index: 1, lower: 20, upper: null, count: 1, color: '#222222' },
          ],
        },
        y: {
          classes: [
            { index: 0, lower: null, upper: 0.2, count: 1, color: '#333333' },
            { index: 1, lower: 0.2, upper: null, count: 1, color: '#444444' },
          ],
        },
        matrix: [
          { ix: 0, iy: 0, count: 1, color: '#aaaaaa' },
          { ix: 1, iy: 0, count: 2, color: '#bbbbbb' },
          { ix: 0, iy: 1, count: 3, color: '#cccccc' },
          { ix: 1, iy: 1, count: 4, color: '#dddddd' },
        ],
        sampled: false,
      },
    }
    const expression = paintExpression(analysis) as unknown[]
    expect(expression[0]).toBe('case')
    expect(expression[1]).toEqual(['all', ['has', 'casos'], ['has', '__d0']])
    const match = (expression[2] as unknown[])[0]
    expect(match).toBe('match')
    const matchArgs = expression[2] as unknown[]
    expect(matchArgs[1]).toEqual([
      '+',
      [
        '*',
        ['step', ['to-number', ['get', '__d0'], 0], 0, 0.2, 1],
        2,
      ],
      ['step', ['to-number', ['get', 'casos'], 0], 0, 20, 1],
    ])
    expect(matchArgs.slice(2)).toEqual([
      0,
      '#aaaaaa',
      1,
      '#bbbbbb',
      2,
      '#cccccc',
      3,
      '#dddddd',
      NO_DATA_COLOR,
    ])
  })

  it('combina color y tamaño en puntos con propiedad derivada', () => {
    const analysis: ExplorerAnalysis = {
      ...base,
      spec: {
        v: 1,
        kind: 'color_size',
        field: 'casos',
        size_field: { k: 'ratio', a: 'casos', b: 'poblacion' },
        method: 'quantile',
        classes: 2,
      },
      dataset: { ...base.dataset, geometry_role: 'point' },
      resolved: [
        { slot: 'field', ref: 'casos', label: 'Casos', type: 'integer', property: 'casos' },
        {
          slot: 'size_field',
          ref: 'ratio(casos,poblacion)',
          label: 'Casos / Población',
          type: 'number',
          property: '__d0',
        },
      ],
      classification: {
        type: 'stepped',
        classes: [
          { index: 0, lower: null, upper: 20, count: 1, color: '#111111' },
          { index: 1, lower: 20, upper: null, count: 1, color: '#222222' },
        ],
        sampled: false,
      },
      size: { min: 0.1, max: 0.4, min_px: 4, max_px: 20 },
    }
    const layers = thematicLayers(analysis, 'src', 'ds-1', 0.8)
    const paint = layers[0].paint as Record<string, unknown>
    expect(layers[0].type).toBe('circle')
    expect(paint['circle-radius']).toEqual([
      'case',
      ['has', '__d0'],
      ['interpolate', ['linear'], ['to-number', ['get', '__d0'], 0.1], 0.1, 4, 0.4, 20],
      4,
    ])
  })

  it('construye capas de mapa de calor con y sin peso', () => {
    const heat: ExplorerAnalysis = {
      ...base,
      spec: { v: 1, kind: 'heatmap', palette: 'heat:default' },
      dataset: { ...base.dataset, geometry_role: 'point' },
      resolved: [],
      classification: {
        type: 'heatmap',
        stops: [
          { offset: 0, color: '#000000' },
          { offset: 1, color: '#ffffff' },
        ],
        sampled: false,
      },
    }
    const simple = thematicLayers(heat, 'src', 'ds-1', 0.7)
    expect(simple).toHaveLength(1)
    expect(simple[0].type).toBe('heatmap')
    const simplePaint = simple[0].paint as Record<string, unknown>
    expect(simplePaint['heatmap-weight']).toBe(1)
    expect(simplePaint['heatmap-opacity']).toBe(0.7)
    expect(simplePaint['heatmap-color']).toEqual([
      'interpolate',
      ['linear'],
      ['heatmap-density'],
      0,
      '#000000',
      1,
      '#ffffff',
    ])

    const weighted: ExplorerAnalysis = {
      ...heat,
      spec: { v: 1, kind: 'heatmap', field: { k: 'ratio', a: 'casos', b: 'poblacion' } },
      resolved: [
        {
          slot: 'field',
          ref: 'ratio(casos,poblacion)',
          label: 'Casos / Población',
          type: 'number',
          property: '__d0',
        },
      ],
    }
    const weightedPaint = thematicLayers(weighted, 'src', 'ds-1', 0.7)[0]
      .paint as Record<string, unknown>
    expect(weightedPaint['heatmap-weight']).toEqual([
      'case',
      ['has', '__d0'],
      ['to-number', ['get', '__d0'], 1],
      0,
    ])
  })
})


describe('expresiones temáticas de agregación', () => {
  it('usa la propiedad __agg del resolved en un tema agregado', () => {
    const analysis = baseAnalysis({
      spec: {
        v: 1,
        kind: 'graduated',
        method: 'equal',
        classes: 2,
        source: { dataset_id: 'source-1', op: 'count' },
      },
      resolved: [
        {
          slot: 'field',
          ref: 'agg:count',
          label: 'Conteo de puntos',
          type: 'number',
          property: '__agg',
        },
      ],
    })
    expect(paintExpression(analysis)).toEqual([
      'case',
      ['has', '__agg'],
      ['step', ['to-number', ['get', '__agg'], 0], '#111111', 50, '#222222'],
      NO_DATA_COLOR,
    ])
  })
})
