import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthSession } from './useAuthSession'

const meBody = {
  user: {
    id: '00000000-0000-0000-0000-000000000001',
    email: 'admin@acme.example.org',
    full_name: 'Admin ACME',
    status: 'active',
    is_platform_admin: false,
    totp_enabled: true,
  },
  tenant_id: '00000000-0000-0000-0000-000000000002',
  membership: {
    id: '00000000-0000-0000-0000-000000000003',
    tenant_id: '00000000-0000-0000-0000-000000000002',
    status: 'active',
    is_org_admin: true,
  },
  is_platform_admin: false,
  roles: ['org_admin'],
  amr: ['pwd', 'totp'],
  session_id: '00000000-0000-0000-0000-000000000004',
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('useAuthSession', () => {
  beforeEach(() => {
    document.cookie = 'nexo_csrf=; Max-Age=0; path=/'
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('refresca una vez y reintenta cuando la API responde 401', async () => {
    const calls: string[] = []
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      calls.push(url)
      if (url.endsWith('/auth/login')) {
        return json({ access_token: 'access-1', expires_in: 900 })
      }
      if (url.endsWith('/auth/me')) return json(meBody)
      if (url.endsWith('/auth/refresh')) {
        return json({ access_token: 'access-2', expires_in: 900 })
      }
      if (url === '/api/datos') {
        const header = new Headers(init?.headers).get('Authorization')
        if (header === 'Bearer access-2') return json({ ok: true })
        return json({ detail: 'No autenticado.' }, 401)
      }
      return json({ detail: 'not found' }, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    const { result } = renderHook(() => useAuthSession('tenant'))
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    await act(async () => {
      await result.current.login('admin@acme.example.org', 'AdminPass123!')
    })
    expect(result.current.isAuthenticated).toBe(true)

    document.cookie = 'nexo_csrf=csrf-token'
    let response: Response | null = null
    await act(async () => {
      response = await result.current.request('/api/datos')
    })

    expect(response!.status).toBe(200)
    expect(calls.filter((url) => url.endsWith('/auth/refresh'))).toHaveLength(1)
    expect(calls.filter((url) => url === '/api/datos')).toHaveLength(2)
  })
})
