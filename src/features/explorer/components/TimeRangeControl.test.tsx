import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TimeRangeControl } from './TimeRangeControl'
import {
  removeTemporalFilters,
  temporalRangeFromFilters,
} from './temporalFilters'
import type { ExplorerFilterField } from '../spec'

const FIELDS: ExplorerFilterField[] = [
  { name: 'fecha', label: 'Fecha', type: 'date' },
  { name: 'creado', label: 'Creado', type: 'datetime' },
  { name: 'categoria', label: 'Categoría', type: 'select' },
]

afterEach(() => {
  vi.useRealTimers()
})

describe('Utilidades temporales', () => {
  it('detecta y quita filtros temporales sin tocar otros filtros', () => {
    const filters = [
      'categoria:eq:urbano',
      'fecha:between:2024-01-01|2024-12-31',
      'fecha:gte:2024-01-01',
      'otro:between:a|b',
    ]
    expect(removeTemporalFilters(filters, 'fecha')).toEqual([
      'categoria:eq:urbano',
      'otro:between:a|b',
    ])
    expect(temporalRangeFromFilters(filters, FIELDS)).toEqual({
      field: FIELDS[0],
      from: '2024-01-01',
      to: '2024-06-01'.slice(0, 0) + '2024-12-31',
    })
  })
})

describe('TimeRangeControl', () => {
  it('aplica un rango de fechas y reemplaza el rango anterior', () => {
    const onFiltersChange = vi.fn()
    render(
      <TimeRangeControl
        fields={FIELDS}
        filters={[
          'categoria:eq:urbano',
          'fecha:between:2023-01-01|2023-12-31',
        ]}
        onFiltersChange={onFiltersChange}
      />,
    )
    expect(screen.getByLabelText('Campo temporal')).toHaveValue('fecha')
    fireEvent.change(screen.getByLabelText('Desde'), {
      target: { value: '2024-01-01' },
    })
    fireEvent.change(screen.getByLabelText('Hasta'), {
      target: { value: '2024-12-31' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar rango' }))
    expect(onFiltersChange).toHaveBeenCalledWith([
      'categoria:eq:urbano',
      'fecha:between:2024-01-01|2024-12-31',
    ])
  })

  it('valida fechas invertidas y construye rangos datetime', () => {
    const onFiltersChange = vi.fn()
    render(
      <TimeRangeControl
        fields={FIELDS}
        filters={[]}
        onFiltersChange={onFiltersChange}
      />,
    )
    fireEvent.change(screen.getByLabelText('Desde'), {
      target: { value: '2024-12-31' },
    })
    fireEvent.change(screen.getByLabelText('Hasta'), {
      target: { value: '2024-01-01' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar rango' }))
    expect(screen.getByRole('alert')).toHaveTextContent('anterior o igual')
    expect(onFiltersChange).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('Campo temporal'), {
      target: { value: 'creado' },
    })
    fireEvent.change(screen.getByLabelText('Desde'), {
      target: { value: '2024-01-01' },
    })
    fireEvent.change(screen.getByLabelText('Hasta'), {
      target: { value: '2024-03-01' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar rango' }))
    expect(onFiltersChange).toHaveBeenCalledWith([
      'creado:between:2024-01-01T00:00:00+00:00|2024-03-01T23:59:59+00:00',
    ])
  })

  it('habilita la reproducción solo para rangos mayores a 30 días y avanza ventanas', () => {
    vi.useFakeTimers()
    const onFiltersChange = vi.fn()
    render(
      <TimeRangeControl
        fields={FIELDS}
        filters={[]}
        onFiltersChange={onFiltersChange}
      />,
    )
    fireEvent.change(screen.getByLabelText('Desde'), {
      target: { value: '2024-01-01' },
    })
    fireEvent.change(screen.getByLabelText('Hasta'), {
      target: { value: '2024-01-20' },
    })
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeDisabled()

    fireEvent.change(screen.getByLabelText('Hasta'), {
      target: { value: '2024-03-15' },
    })
    const play = screen.getByRole('button', { name: 'Reproducir' })
    expect(play).toBeEnabled()
    fireEvent.click(play)
    expect(onFiltersChange).toHaveBeenLastCalledWith([
      'fecha:between:2024-01-01|2024-01-31',
    ])
    act(() => {
      vi.advanceTimersByTime(1200)
    })
    expect(onFiltersChange).toHaveBeenLastCalledWith([
      'fecha:between:2024-01-31|2024-03-01',
    ])
    expect(screen.getByRole('button', { name: 'Detener' })).toBeInTheDocument()
  })
})
