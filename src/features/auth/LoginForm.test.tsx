import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { LoginForm } from './LoginForm'
import { RequirePermission, RequireTenantAuth } from './guards'
import { AuthContext } from './auth-context'
import type { AuthSession } from './useAuthSession'

function fakeSession(overrides: Partial<AuthSession> = {}): AuthSession {
  return {
    scope: 'tenant',
    accessToken: null,
    me: null,
    user: null,
    membership: null,
    roles: [],
    isPlatformAdmin: false,
    permissions: [],
    hasPermission: () => false,
    isAuthenticated: false,
    isLoading: false,
    error: null,
    pending: null,
    setup: null,
    recoveryCodes: [],
    login: vi.fn(async () => 'success' as const),
    verifyCode: vi.fn(async () => 'success' as const),
    logout: vi.fn(async () => undefined),
    refresh: vi.fn(async () => undefined),
    request: vi.fn(async () => ({ status: 200 }) as Response),
    ...overrides,
  }
}

function fillCredentials() {
  fireEvent.change(screen.getByLabelText('Correo'), {
    target: { value: 'admin@acme.example.org' },
  })
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: 'AdminPass123!' },
  })
}

describe('LoginForm', () => {
  it('inicia sesión con correo y contraseña', async () => {
    const session = fakeSession()
    const onSuccess = vi.fn()
    render(
      <LoginForm
        session={session}
        title="Acceso"
        subtitle="Entra"
        onSuccess={onSuccess}
      />,
    )

    fillCredentials()
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(session.login).toHaveBeenCalledWith(
      'admin@acme.example.org',
      'AdminPass123!',
    )
  })

  it('pide el código TOTP cuando el login exige segundo factor', async () => {
    const session = fakeSession({
      login: vi.fn(async () => 'mfa' as const),
      verifyCode: vi.fn(async () => 'success' as const),
    })
    render(
      <LoginForm
        session={session}
        title="Acceso"
        subtitle="Entra"
        onSuccess={() => undefined}
      />,
    )

    fillCredentials()
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    const code = await screen.findByLabelText('Código de 6 dígitos')
    fireEvent.change(code, { target: { value: '123456' } })
    fireEvent.click(screen.getByRole('button', { name: 'Verificar' }))
    await waitFor(() =>
      expect(session.verifyCode).toHaveBeenCalledWith('123456'),
    )
  })

  it('pasa a configurar un autenticador tras usar recovery', async () => {
    const session = fakeSession({
      login: vi.fn(async () => 'mfa' as const),
      verifyCode: vi.fn(async () => 'setup' as const),
      setup: {
        secret: 'JBSWY3DPEHPK3PXP',
        otpauth_uri: 'otpauth://totp/NEXO:test?secret=JBSWY3DPEHPK3PXP',
        qr_data_uri: 'data:image/png;base64,AAAA',
      },
    })
    render(
      <LoginForm
        session={session}
        title="Acceso"
        subtitle="Entra"
        onSuccess={() => undefined}
      />,
    )

    fillCredentials()
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    const code = await screen.findByLabelText('Código de 6 dígitos')
    fireEvent.change(code, { target: { value: 'RECOVERY1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Verificar' }))
    await waitFor(() =>
      expect(screen.getByText('Configura tu segundo factor para continuar.')).toBeInTheDocument(),
    )
  })

  it('muestra el error de la sesión', () => {
    render(
      <LoginForm
        session={fakeSession({ error: 'Credenciales inválidas.' })}
        title="Acceso"
        subtitle="Entra"
        onSuccess={() => undefined}
      />,
    )
    expect(screen.getByText('Credenciales inválidas.')).toBeInTheDocument()
  })
})

describe('RequireTenantAuth', () => {
  it('redirige a /login sin sesión', () => {
    render(
      <AuthContext.Provider value={fakeSession()}>
        <MemoryRouter initialEntries={['/gestion']}>
          <Routes>
            <Route
              path="/gestion"
              element={
                <RequireTenantAuth>
                  <p>Privado</p>
                </RequireTenantAuth>
              }
            />
            <Route path="/login" element={<p>Iniciar sesión</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )
    expect(screen.queryByText('Privado')).not.toBeInTheDocument()
    expect(screen.getByText('Iniciar sesión')).toBeInTheDocument()
  })

  it('muestra el contenido con sesión activa', () => {
    render(
      <AuthContext.Provider value={fakeSession({ isAuthenticated: true })}>
        <MemoryRouter initialEntries={['/gestion']}>
          <Routes>
            <Route
              path="/gestion"
              element={
                <RequireTenantAuth>
                  <p>Privado</p>
                </RequireTenantAuth>
              }
            />
            <Route path="/login" element={<p>Iniciar sesión</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )
    expect(screen.getByText('Privado')).toBeInTheDocument()
  })
})


describe('RequirePermission', () => {
  it('redirige a acceso denegado sin el permiso', () => {
    render(
      <AuthContext.Provider value={fakeSession({ isAuthenticated: true })}>
        <MemoryRouter initialEntries={['/gestion/ajustes/roles']}>
          <Routes>
            <Route
              path="/gestion/ajustes/roles"
              element={
                <RequirePermission permission="role:read">
                  <p>Matriz</p>
                </RequirePermission>
              }
            />
            <Route path="/gestion/acceso-denegado" element={<p>Acceso denegado</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )
    expect(screen.queryByText('Matriz')).not.toBeInTheDocument()
    expect(screen.getByText('Acceso denegado')).toBeInTheDocument()
  })

  it('muestra el contenido con el permiso', () => {
    render(
      <AuthContext.Provider
        value={fakeSession({
          isAuthenticated: true,
          permissions: ['role:read'],
          hasPermission: (permission: string) => permission === 'role:read',
        })}
      >
        <MemoryRouter initialEntries={['/gestion/ajustes/roles']}>
          <Routes>
            <Route
              path="/gestion/ajustes/roles"
              element={
                <RequirePermission permission="role:read">
                  <p>Matriz</p>
                </RequirePermission>
              }
            />
            <Route path="/gestion/acceso-denegado" element={<p>Acceso denegado</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )
    expect(screen.getByText('Matriz')).toBeInTheDocument()
  })
})
