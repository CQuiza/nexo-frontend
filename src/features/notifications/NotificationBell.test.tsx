import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

vi.mock('./api', () => ({
  useUnreadNotifications: () => ({ data: { unread: 2 } }),
  useNotifications: () => ({
    isLoading: false,
    data: {
      items: [
        {
          id: 'n1',
          type: 'governance.approved',
          title: 'Changeset aprobado',
          body: 'Listo para publicar.',
          payload: { href: '/gestion/gobernanza/1' },
          href: '/gestion/gobernanza/1',
          read_at: null,
          created_at: '2026-01-01T00:00:00Z',
        },
      ],
      total: 1,
      unread: 1,
    },
  }),
  useMarkNotificationRead: () => ({ mutateAsync: vi.fn() }),
  useMarkAllRead: () => ({ mutateAsync: vi.fn() }),
}))

import { NotificationBell } from './NotificationBell'

describe('NotificationBell', () => {
  it('muestra el contador y la lista de no leídas', () => {
    render(
      <MemoryRouter>
        <NotificationBell />
      </MemoryRouter>,
    )
    expect(screen.getByLabelText('Notificaciones, 2 sin leer')).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Notificaciones, 2 sin leer'))
    expect(screen.getByText('Changeset aprobado')).toBeInTheDocument()
    expect(screen.getByText('Ver todas')).toBeInTheDocument()
  })
})
