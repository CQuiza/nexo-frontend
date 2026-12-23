import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SelectionPanel } from './SelectionPanel'
import { ValueRefEditor } from './ValueRefEditor'
import type { ExplorerAnalysis, ExplorerField } from '../spec'

const FIELDS: ExplorerField[] = [
  { name: 'casos', label: 'Casos', type: 'integer', role: 'numeric' },
  { name: 'poblacion', label: 'Población', type: 'integer', role: 'numeric' },
  { name: 'categoria', label: 'Categoría', type: 'select', role: 'categorical' },
]

describe('ValueRefEditor', () => {
  it('cambia a indicador derivado con operandos', () => {
    const onChange = vi.fn()
    render(
      <ValueRefEditor
        label="Campo temático"
        fields={FIELDS}
        value="casos"
        onChange={onChange}
      />,
    )
    fireEvent.change(screen.getByLabelText('Campo temático'), {
      target: { value: '__derived_ratio' },
    })
    expect(onChange).toHaveBeenCalledWith({
      k: 'ratio',
      a: 'casos',
      b: 'poblacion',
    })
  })

  it('permite elegir campo derivado y editar operandos', () => {
    const onChange = vi.fn()
    render(
      <ValueRefEditor
        label="Variable X"
        fields={FIELDS}
        value={{ k: 'diff', a: 'casos', b: 'poblacion' }}
        onChange={onChange}
      />,
    )
    fireEvent.change(screen.getByLabelText('Variable X A'), {
      target: { value: 'poblacion' },
    })
    expect(onChange).toHaveBeenCalledWith({
      k: 'diff',
      a: 'poblacion',
      b: 'casos',
    })
  })

  it('notifica campos categóricos para cambiar de tipo', () => {
    const onSelect = vi.fn()
    const onChange = vi.fn()
    render(
      <ValueRefEditor
        label="Campo temático"
        fields={FIELDS}
        value="casos"
        onChange={onChange}
        categoricalFields={[FIELDS[2]]}
        onSelectCategorical={onSelect}
      />,
    )
    fireEvent.change(screen.getByLabelText('Campo temático'), {
      target: { value: 'categoria' },
    })
    expect(onSelect).toHaveBeenCalledWith('categoria')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('permite vaciar un campo opcional', () => {
    const onChange = vi.fn()
    render(
      <ValueRefEditor
        label="Campo de peso (opcional)"
        fields={FIELDS}
        value="casos"
        allowEmpty
        emptyLabel="Sin peso"
        onChange={onChange}
      />,
    )
    fireEvent.change(screen.getByLabelText('Campo de peso (opcional)'), {
      target: { value: '' },
    })
    expect(onChange).toHaveBeenCalledWith(undefined)
  })
})

const ANALYSIS: ExplorerAnalysis = {
  spec: { v: 1, kind: 'graduated', field: 'casos' },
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
  fields: [{ ref: 'casos', label: 'Casos', type: 'integer' }],
  resolved: [
    { slot: 'field', ref: 'casos', label: 'Casos', type: 'integer', property: 'casos' },
    {
      slot: 'field_x',
      ref: 'ratio(casos,poblacion)',
      label: 'Casos / Población',
      type: 'number',
      property: '__d0',
    },
  ],
  stats: { count: 4, nulls: 0, min: 10, max: 40, mean: 25, stddev: 10 },
  histogram: null,
  classification: {
    type: 'stepped',
    classes: [
      { index: 0, lower: null, upper: 20, count: 2, color: '#111111' },
      { index: 1, lower: 20, upper: null, count: 2, color: '#222222' },
    ],
    sampled: false,
  },
  no_data: { count: 0, color: '#9ca3af' },
  palette: { id: 'seq:blues', label: 'Azules', type: 'sequential', stops: [] },
  cached: false,
}

describe('SelectionPanel', () => {
  it('muestra atributos de una feature con etiqueta derivada', () => {
    render(
      <SelectionPanel
        selection={[
          { id: 'a-1', properties: { __id: 'a-1', casos: '10', __d0: '0.5' } },
        ]}
        analysis={ANALYSIS}
        onClear={vi.fn()}
      />,
    )
    expect(screen.getByText('Casos')).toBeInTheDocument()
    expect(screen.getByText('10')).toBeInTheDocument()
    expect(screen.getByText('Casos / Población')).toBeInTheDocument()
    expect(screen.getByText('0.5')).toBeInTheDocument()
    expect(screen.queryByText('__id')).not.toBeInTheDocument()
  })

  it('resume suma y promedio para selección múltiple', () => {
    const onClear = vi.fn()
    render(
      <SelectionPanel
        selection={[
          { id: 'a-1', properties: { __id: 'a-1', casos: '10', __d0: '0.1' } },
          { id: 'a-2', properties: { __id: 'a-2', casos: '30', __d0: '0.3' } },
        ]}
        analysis={ANALYSIS}
        onClear={onClear}
      />,
    )
    expect(screen.getByText(/Selección \(2\)/)).toBeInTheDocument()
    expect(screen.getByText('40')).toBeInTheDocument()
    expect(screen.getByText('20')).toBeInTheDocument()
    expect(screen.getByText('0.4')).toBeInTheDocument()
    expect(screen.getByText('0.2')).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Limpiar selección'))
    expect(onClear).toHaveBeenCalled()
  })
})
