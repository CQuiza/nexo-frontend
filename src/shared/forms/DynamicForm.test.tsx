import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DynamicForm } from './DynamicForm'
import type { FieldSpec } from '@/features/catalog/api'

function field(overrides: Partial<FieldSpec>): FieldSpec {
  return {
    name: 'campo',
    label: 'Campo',
    type: 'string',
    required: false,
    is_public: false,
    masking: 'none',
    help: '',
    default: null,
    options: [],
    validation: {},
    relation: null,
    geo_role: null,
    dimension: '2d',
    searchable: false,
    sortable: false,
    filterable: false,
    aggregatable: false,
    ...overrides,
  }
}

describe('DynamicForm', () => {
  it('genera inputs para los tipos del esquema', () => {
    render(
      <DynamicForm
        fields={[
          field({ name: 'nombre', label: 'Nombre' }),
          field({ name: 'habitantes', label: 'Habitantes', type: 'integer' }),
          field({
            name: 'categoria',
            label: 'Categoría',
            type: 'select',
            options: [{ value: 'urbano', label: 'Urbano' }],
          }),
          field({ name: 'activo', label: 'Activo', type: 'boolean' }),
          field({ name: 'fecha', label: 'Fecha', type: 'date' }),
        ]}
        values={{}}
      />,
    )
    expect(screen.getByLabelText('Nombre')).toHaveAttribute('type', 'text')
    expect(screen.getByLabelText('Habitantes')).toHaveAttribute('type', 'number')
    expect(screen.getByLabelText('Categoría').tagName).toBe('SELECT')
    expect(screen.getByLabelText('Activo')).toHaveAttribute('type', 'checkbox')
    expect(screen.getByLabelText('Fecha')).toHaveAttribute('type', 'date')
  })

  it('notifica cambios y muestra ayuda', () => {
    const onChange = vi.fn()
    render(
      <DynamicForm
        fields={[
          field({
            name: 'nombre',
            label: 'Nombre',
            required: true,
            help: 'Nombre oficial',
          }),
        ]}
        values={{}}
        onChange={onChange}
      />,
    )
    fireEvent.change(screen.getByLabelText(/Nombre/), { target: { value: 'ACME' } })
    expect(onChange).toHaveBeenCalledWith('nombre', 'ACME')
    expect(screen.getByText('Nombre oficial')).toBeInTheDocument()
    expect(screen.getByText('*')).toBeInTheDocument()
  })

  it('muestra el error del servidor junto al campo', () => {
    render(
      <DynamicForm
        fields={[field({ name: 'nombre', label: 'Nombre' })]}
        values={{}}
        errors={{ nombre: 'Este campo es obligatorio.' }}
      />,
    )
    expect(screen.getByText('Este campo es obligatorio.')).toBeInTheDocument()
  })

  it('muestra el estado vacío', () => {
    render(<DynamicForm fields={[]} values={{}} />)
    expect(screen.getByText(/Agrega campos/)).toBeInTheDocument()
  })
})
