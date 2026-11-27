import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EmptyState } from './EmptyState'

describe('EmptyState', () => {
  it('muestra título y descripción', () => {
    render(<EmptyState title="Sin datos" description="Carga un archivo para comenzar." />)
    expect(screen.getByRole('heading', { name: 'Sin datos' })).toBeInTheDocument()
    expect(screen.getByText('Carga un archivo para comenzar.')).toBeInTheDocument()
  })
})
