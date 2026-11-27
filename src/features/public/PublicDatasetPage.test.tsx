import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PublicDatasetPage } from './PublicDatasetPage'

const detail = {
  dataset: {
    id: 'ds-1',
    slug: 'predios',
    name: 'Predios públicos',
    description: 'Predios del municipio.',
    license: 'CC-BY-4.0',
    tags: ['territorio'],
    dcat: { theme: 'Catastro', spatial: 'Municipio', frequency: 'monthly' },
    updated_at: '2026-01-02T00:00:00Z',
  },
  version: 3,
  schema: {
    fields: [
      { name: 'codigo', label: 'Código', type: 'string' },
    ],
  },
  record_count: 1500,
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('PublicDatasetPage', () => {
  it('muestra metadatos y campos públicos sin exponer restringidos', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify(detail), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/catalogo/ds-1']}>
          <Routes>
            <Route path="/catalogo/:datasetId" element={<PublicDatasetPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )
    expect(await screen.findByText('Predios públicos')).toBeInTheDocument()
    expect(screen.getByText('1,500 registros')).toBeInTheDocument()
    expect(screen.getByText('Código')).toBeInTheDocument()
    expect(screen.queryByText('Documento')).not.toBeInTheDocument()
    expect(screen.getAllByText('CC-BY-4.0').length).toBeGreaterThan(0)
  })
})
