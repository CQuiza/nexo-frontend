import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Home } from './Home'

const portal = {
  datasets: [],
  dashboards: [],
  dataset_total: 12,
  dashboard_total: 3,
  categories: [{ id: '1', key: 'catastro', name: 'Catastro' }],
  legal: { privacy: '', terms: '', contact: 'datos@nexo.mx' },
  tenant: {
    slug: 'acme',
    name: 'ACME',
    branding: {
      name: 'ACME',
      logo_url: null,
      primary_color: '#2a292b',
      accent_color: '#d7c465',
      favicon_url: null,
    },
  },
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Home', () => {
  it('presenta las secciones editoriales y los vínculos al portal', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify(portal), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(
      screen.getByRole('heading', {
        name: 'NEXO',
      }),
    ).toBeInTheDocument()
    expect(await screen.findByText('12 datasets')).toBeInTheDocument()
    expect(document.title).toBe('NEXO')
    expect(screen.getByText('El punto de partida')).toBeInTheDocument()
    expect(screen.getByText('Qué es NEXO')).toBeInTheDocument()
    expect(screen.getByText('Workflow')).toBeInTheDocument()
    expect(screen.getByText('Roles por defecto')).toBeInTheDocument()
    expect(screen.getByText('Beneficios')).toBeInTheDocument()
    expect(screen.getByText('Administrador de organización')).toBeInTheDocument()
    expect(screen.getByText('Editor')).toBeInTheDocument()
    expect(screen.getByText('¿Puedo agregar roles personalizados?')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Integra los datos. Conéctalos al territorio.' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Agendar reunión' })).toHaveAttribute(
      'href',
      expect.stringContaining('mailto:datos@nexo.mx'),
    )
    expect(screen.getByRole('link', { name: /Explorar catálogo/ })).toHaveAttribute(
      'href',
      '/catalogo',
    )
  })
})
