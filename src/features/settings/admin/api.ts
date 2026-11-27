import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/auth-context'

export interface TenantBranding {
  name: string
  logo_url: string | null
  primary_color: string
  accent_color: string
  favicon_url: string | null
}

export interface TenantSettings {
  id: string
  slug: string
  name: string
  status: string
  primary_domain: string | null
  settings: {
    timezone?: string
    default_license?: string
    legal?: { privacy?: string; terms?: string; contact?: string }
    api_cors_origins?: string[]
  }
  branding: TenantBranding
  limits: Record<string, number>
}

export interface Member {
  membership_id: string
  user_id: string
  email: string
  full_name: string
  status: string
  is_org_admin: boolean
  dependency_ids: string[]
  roles: { role_id: string; role_key?: string | null; dependency_id?: string | null }[]
}

export interface Invitation {
  id: string
  email: string
  status?: string
  expires_at?: string
  created_at?: string
}

export interface ApiKey {
  id: string
  name: string
  prefix: string
  scopes: string[]
  rate_limit_per_min: number
  daily_quota: number
  monthly_quota: number
  daily_used: number
  monthly_used: number
  expires_at: string | null
  last_used_at: string | null
  revoked_at: string | null
  token?: string | null
}

export interface AuditEvent {
  id: number
  tenant_id: string | null
  actor_type: string
  actor_label: string | null
  action: string
  entity_type: string
  entity_id: string | null
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  request_id: string | null
  ip: string | null
  created_at: string
}

async function problem(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: string; title?: string }
    return body.detail || body.title || 'La operación falló.'
  } catch {
    return 'La operación falló.'
  }
}

function jsonHeaders(): HeadersInit {
  return { 'Content-Type': 'application/json' }
}

export function useTenantSettings() {
  const auth = useAuth()
  return useQuery({
    queryKey: ['admin', 'tenant-settings'],
    queryFn: async () => {
      const response = await auth.request('/api/v1/tenant/settings')
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as TenantSettings
    },
  })
}

export function useUpdateTenantSettings() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const response = await auth.request('/api/v1/tenant/settings', {
        method: 'PATCH',
        headers: jsonHeaders(),
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as TenantSettings
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'tenant-settings'] })
      void queryClient.invalidateQueries({ queryKey: ['tenant'] })
    },
  })
}

export function useTenantUsage() {
  const auth = useAuth()
  return useQuery({
    queryKey: ['admin', 'usage'],
    queryFn: async () => {
      const response = await auth.request('/api/v1/tenant/usage')
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as { limits: Record<string, number>; usage: Record<string, number> }
    },
  })
}

export function useMembers() {
  const auth = useAuth()
  return useQuery({
    queryKey: ['admin', 'members'],
    queryFn: async () => {
      const response = await auth.request('/api/v1/organization/members')
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Member[]
    },
  })
}

export function useUpdateMember() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: Record<string, unknown> }) => {
      const response = await auth.request(`/api/v1/organization/members/${id}`, {
        method: 'PATCH',
        headers: jsonHeaders(),
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Member
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'members'] })
    },
  })
}

export function useResetMemberTotp() {
  const auth = useAuth()
  return useMutation({
    mutationFn: async (body: { user_id: string; password: string; reason: string }) => {
      const response = await auth.request('/api/v1/auth/totp/reset', {
        method: 'POST',
        headers: jsonHeaders(),
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as { message: string }
    },
  })
}

export function useInvitations() {
  const auth = useAuth()
  return useQuery({
    queryKey: ['admin', 'invitations'],
    queryFn: async () => {
      const response = await auth.request('/api/v1/auth/invitations')
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Invitation[]
    },
  })
}

export function useInvite() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const response = await auth.request('/api/v1/auth/invitations', {
        method: 'POST',
        headers: jsonHeaders(),
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Invitation & { dev_token?: string }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'invitations'] })
    },
  })
}

export function useApiKeys() {
  const auth = useAuth()
  return useQuery({
    queryKey: ['admin', 'api-keys'],
    queryFn: async () => {
      const response = await auth.request('/api/v1/auth/api-keys')
      if (!response.ok) throw new Error(await problem(response))
      const data = (await response.json()) as { items: ApiKey[] }
      return data.items
    },
  })
}

export function useCreateApiKey() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const response = await auth.request('/api/v1/auth/api-keys', {
        method: 'POST',
        headers: jsonHeaders(),
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as ApiKey
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'api-keys'] })
    },
  })
}

export function useRevokeApiKey() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const response = await auth.request(`/api/v1/auth/api-keys/${id}`, {
        method: 'DELETE',
      })
      if (!response.ok) throw new Error(await problem(response))
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'api-keys'] })
    },
  })
}

export function useAuditEvents(filters: {
  actor?: string
  action?: string
  entityType?: string
  requestId?: string
}) {
  const auth = useAuth()
  const params = new URLSearchParams()
  if (filters.actor) params.set('actor', filters.actor)
  if (filters.action) params.set('action', filters.action)
  if (filters.entityType) params.set('entity_type', filters.entityType)
  if (filters.requestId) params.set('request_id', filters.requestId)
  params.set('limit', '100')
  return useQuery({
    queryKey: ['admin', 'audit', params.toString()],
    queryFn: async () => {
      const response = await auth.request(`/api/v1/audit/events?${params.toString()}`)
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as { items: AuditEvent[]; total: number }
    },
  })
}

export async function downloadAuditCsv(
  request: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
  filters: { actor?: string; action?: string; entityType?: string },
) {
  const params = new URLSearchParams()
  if (filters.actor) params.set('actor', filters.actor)
  if (filters.action) params.set('action', filters.action)
  if (filters.entityType) params.set('entity_type', filters.entityType)
  const response = await request(`/api/v1/audit/events/export?${params.toString()}`)
  if (!response.ok) throw new Error(await problem(response))
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'auditoria.csv'
  link.click()
  URL.revokeObjectURL(url)
}
