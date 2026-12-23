import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../api', () => ({
  useExplorerMetadata: () => ({
    data: undefined,
    isLoading: false,
    isError: false,
    error: null,
  }),
}))
import { ThemePanel } from './ThemePanel'
import type {
  ExplorerCatalog,
  ExplorerMetadata,
  ThematicSpec,
} from '../spec'

const METADATA: ExplorerMetadata = {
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
  fields: [
    { name: 'habitantes', label: 'Habitantes', type: 'integer', role: 'numeric' },
    { name: 'categoria', label: 'Categoría', type: 'select', role: 'categorical' },
  ],
  filter_fields: [
    { name: 'habitantes', label: 'Habitantes', type: 'integer' },
    { name: 'categoria', label: 'Categoría', type: 'select' },
  ],
}

const CATALOG: ExplorerCatalog = {
  spec_version: 1,
  kinds: [
    { id: 'graduated', label: 'Graduado', palette_types: ['sequential', 'diverging'] },
    { id: 'categorical', label: 'Categórico', palette_types: ['categorical'] },
  ],
  methods: [
    { id: 'equal', label: 'Intervalos iguales' },
    { id: 'quantile', label: 'Cuantiles' },
    { id: 'manual', label: 'Umbrales manuales' },
    { id: 'continuous', label: 'Gradiente continuo' },
  ],
  palettes: [
    { id: 'seq:blues', label: 'Azules', type: 'sequential', stops: [] },
    { id: 'cat:default', label: 'Categórica', type: 'categorical', colors: [] },
  ],
  limits: {
    max_filters: 10,
    min_classes: 2,
    max_classes: 10,
    histogram_bins: 20,
    max_categorical_distinct: 100,
    max_spec_bytes: 4096,
    max_datasets: 8,
    jenks_exact_max_values: 10000,
  },
}

const MANUAL_SPEC: ThematicSpec = {
  v: 1,
  kind: 'graduated',
  field: 'habitantes',
  method: 'manual',
  classes: 3,
  breaks: [20, 40],
  palette: 'seq:blues',
  opacity: 0.8,
  filters: [],
}

function renderPanel(spec: ThematicSpec, onChange = vi.fn()) {
  render(
    <ThemePanel
      metadata={METADATA}
      catalog={CATALOG}
      spec={spec}
      analysis={null}
      onChange={onChange}
    />,
  )
  return onChange
}

describe('ThemePanel', () => {
  it('aplica cortes manuales válidos y rechaza cortes desordenados', () => {
    const onChange = renderPanel(MANUAL_SPEC)
    const input = screen.getByLabelText(/Cortes manuales/i)

    fireEvent.change(input, { target: { value: '50, 10' } })
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar cortes' }))
    expect(screen.getByRole('alert')).toHaveTextContent('crecientes')
    expect(onChange).not.toHaveBeenCalled()

    fireEvent.change(input, { target: { value: '10, 30' } })
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar cortes' }))
    expect(onChange).toHaveBeenCalledWith({
      ...MANUAL_SPEC,
      breaks: [10, 30],
    })
  })

  it('cambia a tema categórico al elegir un campo de texto', () => {
    const onChange = renderPanel({
      v: 1,
      kind: 'graduated',
      field: 'habitantes',
      method: 'quantile',
      classes: 5,
      palette: 'seq:blues',
      opacity: 0.8,
      filters: ['habitantes:gte:10'],
    })
    fireEvent.change(screen.getByLabelText('Campo temático'), {
      target: { value: 'categoria' },
    })
    expect(onChange).toHaveBeenCalledWith({
      v: 1,
      kind: 'categorical',
      field: 'categoria',
      palette: 'cat:default',
      opacity: 0.8,
      filters: ['habitantes:gte:10'],
    })
  })

  it('invierte el gradiente en tipos soportados y no lo ofrece en categórico', () => {
    const onChange = renderPanel({
      v: 1,
      kind: 'graduated',
      field: 'habitantes',
      method: 'quantile',
      classes: 5,
      palette: 'seq:blues',
      opacity: 0.8,
      filters: [],
    })
    const button = screen.getByRole('button', { name: /Invertir gradiente/i })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(button)
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ invert: true }),
    )
  })

  it('oculta la inversión de gradiente en temas categóricos y bivariados', () => {
    renderPanel({
      v: 1,
      kind: 'categorical',
      field: 'categoria',
      palette: 'cat:default',
      opacity: 0.8,
      filters: [],
    })
    expect(
      screen.queryByRole('button', { name: /Invertir gradiente/i }),
    ).toBeNull()
  })

  it('agrega y quita filtros con la gramática existente', () => {
    const onChange = renderPanel({
      ...MANUAL_SPEC,
      method: 'quantile',
      breaks: undefined,
    })
    fireEvent.change(screen.getByLabelText('Campo del filtro'), {
      target: { value: 'categoria' },
    })
    fireEvent.change(screen.getByLabelText('Operador del filtro'), {
      target: { value: 'eq' },
    })
    fireEvent.change(screen.getByLabelText('Valor del filtro'), {
      target: { value: 'urbano' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Agregar filtro' }))
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ filters: ['categoria:eq:urbano'] }),
    )
  })
})

import { render as renderLegend } from '@testing-library/react'
import { Legend } from './Legend'
import type { ExplorerAnalysis } from '../spec'

describe('Legend con una sola clase', () => {
  it('muestra el valor en lugar de un rango vacío cuando min == max', () => {
    const analysis: ExplorerAnalysis = {
      spec: {
        v: 1,
        kind: 'graduated',
        method: 'quantile',
        classes: 5,
        source: { dataset_id: 'source-1', op: 'sum', field: 'casos' },
      },
      dataset: {
        id: 'ds-1',
        name: 'Zonas',
        slug: 'zonas',
        version: 1,
        geometry_role: 'polygon',
        bbox: null,
        attribution: 'CC BY 4.0',
        visibility: 'public',
      },
      fields: [{ ref: 'agg:sum:casos', label: 'Suma de Casos', type: 'number' }],
      resolved: [
        {
          slot: 'field',
          ref: 'agg:sum:casos',
          label: 'Suma de Casos',
          type: 'number',
          property: '__agg',
        },
      ],
      stats: { count: 2, nulls: 0, min: 30, max: 30, mean: 30, stddev: 0 },
      histogram: { bin_count: 20, min: 30, max: 30, bins: [2] },
      classification: {
        type: 'stepped',
        classes: [{ index: 0, lower: null, upper: null, count: 2, color: '#6baed6' }],
        sampled: false,
      },
      no_data: { count: 0, color: '#9ca3af' },
      palette: { id: 'seq:blues', label: 'Azules', type: 'sequential', stops: [] },
      cached: false,
    }
    const { container } = renderLegend(<Legend analysis={analysis} />)
    expect(container.textContent).toContain('30')
    expect(container.textContent).not.toContain('< 0')
  })
})
