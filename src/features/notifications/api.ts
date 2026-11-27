import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/auth-context'

export interface Notification {
  id: string
  type: string
  title: string
  body: string
  payload: Record<string, unknown>
  href: string | null
  read_at: string | null
  created_at: string
}

export interface NotificationPage {
  items: Notification[]
  total: number
  unread: number
  limit: number
  offset: number
}

export interface NotificationPreference {
  type: string
  in_app: boolean
  email: boolean
  critical: boolean
}

async function problem(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: string; title?: string }
    return body.detail || body.title || 'La operación falló.'
  } catch {
    return 'La operación falló.'
  }
}

export function useNotifications(limit = 10) {
  const auth = useAuth()
  return useQuery({
    queryKey: ['notifications', 'list', limit],
    queryFn: async () => {
      const response = await auth.request(`/api/v1/notifications?limit=${limit}`)
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as NotificationPage
    },
  })
}

export function useUnreadNotifications() {
  const auth = useAuth()
  return useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: async () => {
      const response = await auth.request('/api/v1/notifications/unread-count')
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as { unread: number }
    },
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  })
}

export function useMarkNotificationRead() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const response = await auth.request(`/api/v1/notifications/${id}/read`, {
        method: 'POST',
      })
      if (!response.ok) throw new Error(await problem(response))
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}

export function useMarkAllRead() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const response = await auth.request('/api/v1/notifications/read-all', {
        method: 'POST',
      })
      if (!response.ok) throw new Error(await problem(response))
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}

export function useNotificationPreferences() {
  const auth = useAuth()
  return useQuery({
    queryKey: ['notifications', 'preferences'],
    queryFn: async () => {
      const response = await auth.request('/api/v1/notifications/preferences')
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as NotificationPreference[]
    },
  })
}

export function useUpdateNotificationPreferences() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (items: Omit<NotificationPreference, 'critical'>[]) => {
      const response = await auth.request('/api/v1/notifications/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as NotificationPreference[]
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['notifications', 'preferences'], data)
    },
  })
}
