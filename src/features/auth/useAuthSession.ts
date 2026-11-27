import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { components } from '@/shared/api/schema'

type LoginResponse = components['schemas']['LoginResponse']
type MeResponse = components['schemas']['MeResponse']
type TotpSetupResponse = components['schemas']['TotpSetupResponse']
type TotpVerifyResponse = components['schemas']['TotpVerifyResponse']

export type AuthScope = 'tenant' | 'platform'
type Pending = { kind: 'mfa'; token: string } | { kind: 'setup'; token: string }
type LoginOutcome = 'success' | 'mfa' | 'setup'

function cookie(name: string): string {
  if (typeof document === 'undefined') return ''
  const match = document.cookie
    .split('; ')
    .find((item) => item.startsWith(`${name}=`))
  return match ? decodeURIComponent(match.split('=').slice(1).join('=')) : ''
}

async function problem(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: string; title?: string }
    return body.detail || body.title || 'La operación falló.'
  } catch {
    return 'La operación falló.'
  }
}

export function useAuthSession(scope: AuthScope) {
  const base = scope === 'platform' ? '/api/v1/platform/auth' : '/api/v1/auth'
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [me, setMe] = useState<MeResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<Pending | null>(null)
  const [setup, setSetup] = useState<TotpSetupResponse | null>(null)
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([])
  const tokenRef = useRef<string | null>(null)
  const refreshInFlight = useRef<Promise<string | null> | null>(null)

  const setToken = useCallback((token: string | null) => {
    tokenRef.current = token
    setAccessToken(token)
  }, [])

  const loadMe = useCallback(
    async (token: string | null) => {
      const headers = new Headers()
      if (token) headers.set('Authorization', `Bearer ${token}`)
      const impersonation =
        scope === 'tenant' ? window.sessionStorage.getItem('nexo.impersonation_token') : null
      if (impersonation && !token) headers.set('X-Impersonation-Token', impersonation)
      const response = await fetch(`${base}/me`, {
        credentials: 'include',
        headers,
      })
      if (!response.ok) {
        throw new Error(await problem(response))
      }
      const data = (await response.json()) as MeResponse
      setMe(data)
      return data
    },
    [base, scope],
  )

  const applyLogin = useCallback(
    async (login: LoginResponse) => {
      if (!login.access_token) {
        throw new Error('El servidor no devolvió un token de acceso.')
      }
      setToken(login.access_token)
      setPending(null)
      setSetup(null)
      // La sesión de plataforma no debe borrar una impersonación de tenant en curso.
      if (scope === 'tenant') {
        window.sessionStorage.removeItem('nexo.impersonation_token')
      }
      await loadMe(login.access_token)
    },
    [loadMe, scope, setToken],
  )

  const refreshAccess = useCallback(async (): Promise<string | null> => {
    // Evita dos refresh concurrentes con el mismo token rotado (StrictMode,
    // varios hooks o solicitudes en paralelo).
    if (refreshInFlight.current) return refreshInFlight.current
    const request = (async () => {
      const csrf = cookie('nexo_csrf')
      if (!csrf) return null
      const response = await fetch(`${base}/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'X-CSRF-Token': csrf },
      })
      if (!response.ok) {
        setToken(null)
        return null
      }
      const login = (await response.json()) as LoginResponse
      await applyLogin(login)
      return login.access_token ?? null
    })()
    refreshInFlight.current = request
    try {
      return await request
    } finally {
      refreshInFlight.current = null
    }
  }, [applyLogin, base, setToken])

  const refresh = useCallback(async () => {
    try {
      const impersonation =
        scope === 'tenant' ? window.sessionStorage.getItem('nexo.impersonation_token') : null
      if (impersonation) {
        const response = await fetch(`${base}/me`, {
          credentials: 'include',
          headers: { 'X-Impersonation-Token': impersonation },
        })
        if (response.ok) {
          setMe((await response.json()) as MeResponse)
          setToken(null)
          return
        }
        // Una impersonación nunca debe degradar a una sesión de tenant normal:
        // eso mezclaría identidades y perdería el contexto auditado.
        window.sessionStorage.removeItem('nexo.impersonation_token')
        setMe(null)
        setToken(null)
        setError('La impersonación expiró. Vuelve a iniciarla desde la consola de plataforma.')
        return
      }
      const token = await refreshAccess()
      if (!token) {
        setMe(null)
      }
    } catch {
      setToken(null)
      setMe(null)
    } finally {
      setLoading(false)
    }
  }, [base, refreshAccess, scope, setToken])

  const request = useCallback(
    async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const send = (token: string | null) => {
        const headers = new Headers(init.headers)
        if (token) headers.set('Authorization', `Bearer ${token}`)
        const impersonation =
          scope === 'tenant' ? window.sessionStorage.getItem('nexo.impersonation_token') : null
        if (impersonation) headers.set('X-Impersonation-Token', impersonation)
        const csrf = cookie('nexo_csrf')
        if (csrf) headers.set('X-CSRF-Token', csrf)
        return fetch(input, { ...init, credentials: 'include', headers })
      }
      let response = await send(tokenRef.current)
      if (
        response.status === 401 &&
        tokenRef.current &&
        !window.sessionStorage.getItem('nexo.impersonation_token')
      ) {
        const token = await refreshAccess().catch(() => null)
        if (token) response = await send(token)
      }
      return response
    },
    [refreshAccess, scope],
  )

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    if (!accessToken) return
    const timer = window.setTimeout(() => {
      void refresh()
    }, 12 * 60 * 1000)
    return () => window.clearTimeout(timer)
  }, [accessToken, refresh])

  const login = useCallback(
    async (email: string, password: string): Promise<LoginOutcome> => {
      setError(null)
      setLoading(true)
      try {
        const response = await fetch(`${base}/login`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        })
        const data = (await response.json()) as LoginResponse
        if (response.status === 200) {
          await applyLogin(data)
          return 'success'
        }
        if (response.status === 202 && data.totp_setup_required && data.setup_token) {
          const setupResponse = await fetch(`${base}/totp/setup`, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ setup_token: data.setup_token }),
          })
          if (!setupResponse.ok) throw new Error(await problem(setupResponse))
          setSetup((await setupResponse.json()) as TotpSetupResponse)
          setPending({ kind: 'setup', token: data.setup_token })
          return 'setup'
        }
        if (response.status === 202 && data.mfa_required && data.mfa_token) {
          setPending({ kind: 'mfa', token: data.mfa_token })
          return 'mfa'
        }
        throw new Error(
          (data as { detail?: string; title?: string }).detail ||
            (data as { title?: string }).title ||
            'No se pudo iniciar sesión.',
        )
      } catch (exc) {
        const message = exc instanceof Error ? exc.message : 'No se pudo iniciar sesión.'
        setError(message)
        throw exc
      } finally {
        setLoading(false)
      }
    },
    [applyLogin, base],
  )

  const verifyCode = useCallback(
    async (code: string): Promise<'success' | 'setup'> => {
      if (!pending) throw new Error('No hay un segundo factor pendiente.')
      setError(null)
      setLoading(true)
      try {
        if (pending.kind === 'setup') {
          const response = await fetch(`${base}/totp/verify`, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ setup_token: pending.token, code }),
          })
          if (!response.ok) throw new Error(await problem(response))
          const data = (await response.json()) as TotpVerifyResponse
          setRecoveryCodes(data.recovery_codes)
          await applyLogin(data.login)
          return 'success'
        }
        const response = await fetch(`${base}/login/mfa`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mfa_token: pending.token, code }),
        })
        const data = (await response.json()) as LoginResponse
        if (response.status === 202 && data.totp_setup_required && data.setup_token) {
          const setupResponse = await fetch(`${base}/totp/setup`, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ setup_token: data.setup_token }),
          })
          if (!setupResponse.ok) throw new Error(await problem(setupResponse))
          setSetup((await setupResponse.json()) as TotpSetupResponse)
          setPending({ kind: 'setup', token: data.setup_token })
          return 'setup'
        }
        if (!response.ok) throw new Error((data as { detail?: string }).detail || 'Código inválido.')
        await applyLogin(data)
        return 'success'
      } catch (exc) {
        const message = exc instanceof Error ? exc.message : 'Código inválido.'
        setError(message)
        throw exc
      } finally {
        setLoading(false)
      }
    },
    [applyLogin, base, pending],
  )

  const logout = useCallback(async () => {
    const csrf = cookie('nexo_csrf')
    if (accessToken && csrf) {
      await fetch(`${base}/logout`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'X-CSRF-Token': csrf,
        },
      })
    }
    if (scope === 'tenant') {
      window.sessionStorage.removeItem('nexo.impersonation_token')
    }
    setToken(null)
    setMe(null)
    setPending(null)
    setSetup(null)
    setRecoveryCodes([])
  }, [accessToken, base, scope, setToken])

  return useMemo(
    () => ({
      scope,
      accessToken,
      me,
      user: me?.user ?? null,
      membership: me?.membership ?? null,
      roles: me?.roles ?? [],
      isPlatformAdmin: me?.is_platform_admin ?? false,
      permissions: me?.permissions ?? [],
      hasPermission: (permission: string) =>
        Boolean(me?.permissions?.includes(permission) || me?.permissions?.includes('*')),
      isAuthenticated: Boolean(me),
      isLoading: loading,
      error,
      pending,
      setup,
      recoveryCodes,
      login,
      verifyCode,
      logout,
      refresh,
      request,
    }),
    [
      accessToken,
      error,
      loading,
      login,
      logout,
      me,
      pending,
      recoveryCodes,
      refresh,
      request,
      scope,
      setup,
      verifyCode,
    ],
  )
}

export type AuthSession = ReturnType<typeof useAuthSession>
