import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DynamicTable, type DynamicColumn } from './DynamicTable'

interface Row {
  id: string
  name: string
  count: number
}

const columns: DynamicColumn<Row>[] = [
  { key: 'name', header: 'Nombre' },
  { key: 'count', header: 'Total' },
  {
    key: 'custom',
    header: 'Etiqueta',
    render: (row) => `#${row.id}`,
  },
]

describe('DynamicTable', () => {
  it('renderiza columnas, filas y render personalizado', () => {
    render(
      <DynamicTable
        columns={columns}
        rows={[
          { id: 'a', name: 'Predios', count: 12 },
          { id: 'b', name: 'Vías', count: 3 },
        ]}
        rowKey={(row) => row.id}
      />,
    )
    expect(screen.getByText('Nombre')).toBeInTheDocument()
    expect(screen.getByText('Predios')).toBeInTheDocument()
    expect(screen.getByText('Vías')).toBeInTheDocument()
    expect(screen.getByText('#a')).toBeInTheDocument()
  })

  it('muestra el vacío', () => {
    render(
      <DynamicTable
        columns={columns}
        rows={[]}
        rowKey={(row) => row.id}
        empty="Sin registros."
      />,
    )
    expect(screen.getByText('Sin registros.')).toBeInTheDocument()
  })
})
