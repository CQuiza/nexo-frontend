import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { WidgetRenderer } from './WidgetRenderer'
import type { WidgetResult } from './api'

const base: WidgetResult = {
  widget_id: 'w1',
  type: 'kpi',
  title: 'Total',
  data: [],
  value: 1234.5,
  columns: [],
  rows: [],
  total: null,
  cached: false,
}

describe('WidgetRenderer', () => {
  it('formatea un KPI numérico', () => {
    render(<WidgetRenderer result={base} />)
    expect(screen.getByText('1,234.5')).toBeInTheDocument()
  })

  it('renderiza una tabla con columnas y filas', () => {
    render(
      <WidgetRenderer
        result={{
          ...base,
          type: 'table',
          columns: ['codigo', 'total'],
          rows: [{ codigo: 'A-1', total: 10 }],
          total: 1,
        }}
      />,
    )
    expect(screen.getByText('codigo')).toBeInTheDocument()
    expect(screen.getByText('A-1')).toBeInTheDocument()
    expect(screen.getByText('1 registros en total')).toBeInTheDocument()
  })

  it('muestra el error del widget', () => {
    render(<WidgetRenderer result={{ ...base, error: 'Campo restringido' }} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Campo restringido')
  })

  it('avisa si un widget de mapa no trae payload', () => {
    render(<WidgetRenderer result={{ ...base, type: 'map', width: 12 }} />)
    expect(screen.getByText('Mapa no disponible.')).toBeInTheDocument()
  })
})
