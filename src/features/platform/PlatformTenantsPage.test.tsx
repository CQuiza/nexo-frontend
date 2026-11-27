import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PlatformTenantsPage } from './PlatformTenantsPage'
import { PlatformAuthProvider } from '@/features/auth/PlatformAuthProvider'
import { ToastProvider } from '@/shared/ui/toast'

describe('PlatformTenantsPage', () => {
  it('muestra sesión requerida sin token estático', async () => {
    window.sessionStorage.clear()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <PlatformAuthProvider>
        <QueryClientProvider client={client}>
          <ToastProvider>
            <MemoryRouter>
              <PlatformTenantsPage />
            </MemoryRouter>
          </ToastProvider>
        </QueryClientProvider>
      </PlatformAuthProvider>,
    )
    expect(screen.queryByLabelText('Token de plataforma')).not.toBeInTheDocument()
    expect(await screen.findByText('Sesión requerida')).toBeInTheDocument()
  })
})
