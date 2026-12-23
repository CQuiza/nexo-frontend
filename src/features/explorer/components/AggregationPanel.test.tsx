import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AggregationPanel } from './AggregationPanel'
import type { ExplorerMetadata, ThematicSpec } from '../spec'

const sourceMetadata: ExplorerMetadata = {
  dataset: {
    id: 'source-1',
    name: 'Puntos',
    slug: 'puntos',
    version: 1,
    geometry_role: 'point',
    bbox: [-75, 4, -74, 5],
    attribution: 'CC BY 4.0',
    visibility: 'public',
  },
  fields: [
    { name: 'casos', label: 'Casos', type: 'integer', role: 'numeric' },
    { name: 'poblacion', label: 'Población', type: 'integer', role: 'numeric' },
    { name: 'fecha', label: 'Fecha', type: 'date', role: 'categorical' },
  ],
  filter_fields: [
    { name: 'casos', label: 'Casos', type: 'integer' },
    { name: 'fecha', label: 'Fecha', type: 'date' },
  ],
}

vi.mock('../api', () => ({
  useExplorerMetadata: () => ({
    data: sourceMetadata,
    isLoading: false,
    isError: false,
    error: null,
  }),
}))

const targetFields = [
  { name: 'habitantes', label: 'Habitantes', type: 'integer', role: 'numeric' as const },
  { name: 'zona', label: 'Zona', type: 'select', role: 'categorical' as const },
]

const SOURCE_LAYERS = [{ dataset_id: 'source-1', name: 'Puntos' }]

describe('AggregationPanel', () => {
  it('activa la agregación eliminando el campo del destino', () => {
    const onChange = vi.fn()
    const spec: ThematicSpec = {
      v: 1,
      kind: 'graduated',
      field: 'habitantes',
      method: 'quantile',
      classes: 5,
      palette: 'seq:blues',
      opacity: 0.8,
      filters: [],
    }
    render(
      <AggregationPanel
        sourceLayers={SOURCE_LAYERS}
        targetFields={targetFields}
        spec={spec}
        onChange={onChange}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Agregar puntos de otra capa' }))
    expect(onChange).toHaveBeenCalledWith({
      v: 1,
      kind: 'graduated',
      method: 'quantile',
      classes: 5,
      palette: 'seq:blues',
      opacity: 0.8,
      filters: [],
      source: { dataset_id: 'source-1', op: 'count' },
    })
  })

  it('cambia la operación, pide campo y aplica filtros temporales de origen', () => {
    const onChange = vi.fn()
    const spec: ThematicSpec = {
      v: 1,
      kind: 'graduated',
      method: 'quantile',
      classes: 5,
      palette: 'seq:blues',
      opacity: 0.8,
      filters: [],
      source: { dataset_id: 'source-1', op: 'count' },
    }
    render(
      <AggregationPanel
        sourceLayers={SOURCE_LAYERS}
        targetFields={targetFields}
        spec={spec}
        onChange={onChange}
      />,
    )
    fireEvent.change(screen.getByLabelText('Operación de agregación'), {
      target: { value: 'sum' },
    })
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        source: { dataset_id: 'source-1', op: 'sum', field: 'casos' },
      }),
    )
    onChange.mockClear()
    fireEvent.change(screen.getByLabelText('Desde'), {
      target: { value: '2024-01-01' },
    })
    fireEvent.change(screen.getByLabelText('Hasta'), {
      target: { value: '2024-12-31' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar rango' }))
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        source: {
          dataset_id: 'source-1',
          op: 'count',
          filters: ['fecha:between:2024-01-01|2024-12-31'],
        },
      }),
    )
  })

  it('quita la agregación y restaura el campo numérico del destino', () => {
    const onChange = vi.fn()
    const spec: ThematicSpec = {
      v: 1,
      kind: 'graduated',
      method: 'quantile',
      classes: 5,
      palette: 'seq:blues',
      opacity: 0.8,
      filters: [],
      source: { dataset_id: 'source-1', op: 'count' },
    }
    render(
      <AggregationPanel
        sourceLayers={SOURCE_LAYERS}
        targetFields={targetFields}
        spec={spec}
        onChange={onChange}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Quitar agregación' }))
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'graduated',
        field: 'habitantes',
      }),
    )
    expect(onChange.mock.calls[0][0].source).toBeUndefined()
  })
})
