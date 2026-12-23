import { describe, expect, it } from 'vitest'
import {
  decodeSpec,
  defaultSpec,
  encodeSpec,
  sanitizeSpec,
  specIsSupported,
  type ThematicSpec,
} from './spec'

const FIELDS = [
  { name: 'categoria', label: 'Categoría', type: 'select', role: 'categorical' as const },
  { name: 'habitantes', label: 'Habitantes', type: 'integer', role: 'numeric' as const },
]

describe('spec temática', () => {
  it('elige por defecto el primer campo numérico y si no el categórico', () => {
    expect(defaultSpec(FIELDS)).toEqual({
      v: 1,
      kind: 'graduated',
      field: 'habitantes',
      method: 'quantile',
      classes: 5,
      palette: 'seq:blues',
      opacity: 0.8,
      filters: [],
    })
    expect(defaultSpec([FIELDS[0]])).toMatchObject({
      kind: 'categorical',
      field: 'categoria',
      palette: 'cat:default',
    })
    expect(defaultSpec([])).toBeNull()
  })

  it('codifica y decodifica la spec en base64url con UTF-8', () => {
    const spec: ThematicSpec = {
      v: 1,
      kind: 'graduated',
      field: 'habitantes',
      method: 'manual',
      classes: 3,
      breaks: [10, 20],
      palette: 'seq:greens',
      opacity: 0.6,
      filters: ['categoria:eq:urbano', 'nombre:contains:Peña'],
    }
    const encoded = encodeSpec(spec)
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(decodeSpec(encoded)).toEqual(spec)
  })

  it('tolera entradas inválidas en la URL', () => {
    expect(decodeSpec(null)).toBeNull()
    expect(decodeSpec('')).toBeNull()
    expect(decodeSpec('no-es-base64url')).toBeNull()
    expect(decodeSpec(encodeSpec({ v: 2, kind: 'graduated', field: 'x' } as never))).toBeNull()
    expect(decodeSpec(encodeSpec({ v: 1, kind: 'graduated', field: 'x', classes: 1 } as never))).toBeNull()
  })

  it('rechaza claves o valores fuera del contrato', () => {
    expect(sanitizeSpec(null)).toBeNull()
    expect(sanitizeSpec({ v: 1, kind: 'heatmap2', field: 'x' })).toBeNull()
    expect(sanitizeSpec({ v: 1, kind: 'graduated', field: 'x', opacity: 2 })).toBeNull()
    expect(sanitizeSpec({ v: 1, kind: 'graduated', field: 'x', breaks: ['a'] })).toBeNull()
    expect(sanitizeSpec({ v: 1, kind: 'categorical', field: 'x', filters: [1] })).toBeNull()
    expect(
      sanitizeSpec({ v: 1, kind: 'categorical', field: 'x', palette: 'cat:default' }),
    ).toEqual({
      v: 1,
      kind: 'categorical',
      field: 'x',
      palette: 'cat:default',
    })
  })
})

describe('spec temática fase 3', () => {
  it('codifica ValueRef derivados y variables múltiples', () => {
    const spec: ThematicSpec = {
      v: 1,
      kind: 'bivariate',
      field_x: 'casos',
      field_y: { k: 'ratio', a: 'casos', b: 'poblacion' },
      method: 'quantile',
      classes: 3,
      palette: 'biv:blue_red',
      opacity: 0.8,
      filters: [],
    }
    expect(decodeSpec(encodeSpec(spec))).toEqual(spec)
  })

  it('valida referencias derivadas en sanitizeSpec', () => {
    expect(sanitizeSpec({ v: 1, kind: 'graduated', field: { k: 'per_area', a: 'casos' } })).toEqual({
      v: 1,
      kind: 'graduated',
      field: { k: 'per_area', a: 'casos' },
    })
    expect(sanitizeSpec({ v: 1, kind: 'graduated', field: { k: 'ratio', a: 'casos' } })).toBeNull()
    expect(
      sanitizeSpec({
        v: 1,
        kind: 'graduated',
        field: { k: 'per_area', a: 'casos', b: 'poblacion' },
      }),
    ).toBeNull()
    expect(sanitizeSpec({ v: 1, kind: 'heatmap' })).toEqual({ v: 1, kind: 'heatmap' })
    expect(sanitizeSpec({ v: 1, kind: 'bivariate', field_x: 'casos' })).toBeNull()
    expect(
      sanitizeSpec({
        v: 1,
        kind: 'color_size',
        field: 'casos',
        size_field: 'poblacion',
        size: { min_px: 4, max_px: 18 },
      }),
    ).toEqual({
      v: 1,
      kind: 'color_size',
      field: 'casos',
      size_field: 'poblacion',
      size: { min_px: 4, max_px: 18 },
    })
  })

  it('valida soporte de la spec contra los campos del dataset', () => {
    const fields = [
      { name: 'casos', label: 'Casos', type: 'integer', role: 'numeric' as const },
      { name: 'poblacion', label: 'Población', type: 'integer', role: 'numeric' as const },
      { name: 'categoria', label: 'Categoría', type: 'select', role: 'categorical' as const },
    ]
    expect(
      specIsSupported(
        {
          v: 1,
          kind: 'graduated',
          field: { k: 'ratio', a: 'casos', b: 'poblacion' },
        },
        fields,
      ),
    ).toBe(true)
    expect(
      specIsSupported(
        { v: 1, kind: 'color_size', field: 'casos', size_field: 'categoria' },
        fields,
      ),
    ).toBe(false)
    expect(specIsSupported({ v: 1, kind: 'heatmap' }, fields)).toBe(true)
  })
})

describe('spec temática fase 4', () => {
  it('valida la agregación espacial en spec graduada', () => {
    const spec: ThematicSpec = {
      v: 1,
      kind: 'graduated',
      source: {
        dataset_id: '11111111-1111-1111-1111-111111111111',
        op: 'sum',
        field: 'casos',
        filters: ['fecha:between:2024-01-01|2024-12-31'],
      },
      method: 'quantile',
      classes: 5,
      palette: 'seq:blues',
    }
    expect(decodeSpec(encodeSpec(spec))).toEqual(spec)
    expect(
      sanitizeSpec({
        v: 1,
        kind: 'graduated',
        source: { dataset_id: 'aaa', op: 'count' },
      }),
    ).toEqual({
      v: 1,
      kind: 'graduated',
      source: { dataset_id: 'aaa', op: 'count' },
    })
    expect(
      sanitizeSpec({
        v: 1,
        kind: 'graduated',
        field: 'casos',
        source: { dataset_id: 'aaa', op: 'count' },
      }),
    ).toBeNull()
    expect(
      sanitizeSpec({
        v: 1,
        kind: 'graduated',
        source: { dataset_id: 'aaa', op: 'sum' },
      }),
    ).toBeNull()
    expect(
      sanitizeSpec({
        v: 1,
        kind: 'graduated',
        source: { dataset_id: 'aaa', op: 'count', field: 'casos' },
      }),
    ).toBeNull()
    expect(
      sanitizeSpec({
        v: 1,
        kind: 'categorical',
        field: 'categoria',
        source: { dataset_id: 'aaa', op: 'count' },
      }),
    ).toBeNull()
    expect(
      sanitizeSpec({
        v: 1,
        kind: 'graduated',
        source: { dataset_id: 'aaa', op: 'median' },
      }),
    ).toBeNull()
  })
})


describe('spec temática: inversión de gradiente', () => {
  it('conserva invert en tipos con gradiente permitidos', () => {
    for (const spec of [
      {
        v: 1,
        kind: 'graduated',
        field: 'habitantes',
        invert: true,
      },
      {
        v: 1,
        kind: 'proportional',
        field: 'habitantes',
        palette: 'seq:blues',
        invert: true,
      },
      {
        v: 1,
        kind: 'color_size',
        field: 'habitantes',
        size_field: 'habitantes',
        palette: 'seq:blues',
        invert: true,
      },
      {
        v: 1,
        kind: 'heatmap',
        invert: true,
      },
    ] as const) {
      expect(decodeSpec(encodeSpec(spec))).toEqual(spec)
    }
  })

  it('rechaza invert en tipos no soportados o valores no booleanos', () => {
    expect(
      sanitizeSpec({
        v: 1,
        kind: 'categorical',
        field: 'categoria',
        invert: true,
      }),
    ).toBeNull()
    expect(
      sanitizeSpec({
        v: 1,
        kind: 'bivariate',
        field_x: 'habitantes',
        field_y: 'habitantes',
        invert: true,
      }),
    ).toBeNull()
    expect(
      sanitizeSpec({
        v: 1,
        kind: 'graduated',
        field: 'habitantes',
        invert: 'true',
      }),
    ).toBeNull()
  })
})
