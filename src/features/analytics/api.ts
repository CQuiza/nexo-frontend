import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/auth-context'
import type {
  MapWidgetPayload,
  MapWidgetView,
  ThematicSpec,
} from '@/features/explorer/spec'

export type WidgetType = 'kpi' | 'bar' | 'line' | 'pie' | 'table' | 'map'

export interface Dashboard {
  id: string
  slug: string
  title: string
  description: string
  visibility: 'private' | 'internal' | 'public'
  status: 'draft' | 'published' | 'archived'
  layout: Record<string, unknown>
  filters: string[]
  version: number
  widget_count: number
  published_at: string | null
  created_at: string
  updated_at: string
}

export interface WidgetConfig {
  aggregation?: string
  field?: string | null
  group_by?: string | null
  bucket?: string | null
  filters?: string[]
  limit?: number
  sort?: string
  columns?: string[]
  v?: number
  theme?: ThematicSpec
  view?: MapWidgetView
}

export interface Widget {
  id: string
  dashboard_id: string
  dataset_id: string
  type: WidgetType
  title: string
  description?: string
  config: WidgetConfig
  position: number
  width: number
}

export interface WidgetResult {
  widget_id: string | null
  type: WidgetType
  title: string
  description?: string
  data: { label: unknown; value: number | null }[]
  value: number | null
  columns: string[]
  rows: Record<string, unknown>[]
  total: number | null
  cached: boolean
  width?: number | null
  map?: MapWidgetPayload
  error?: string
}

export interface DashboardData {
  dashboard: Dashboard
  widgets: WidgetResult[]
  filters: string[]
}

export interface ExportJob {
  id: string
  dashboard_id: string
  widget_id: string | null
  format: 'csv' | 'pdf'
  status: 'queued' | 'running' | 'ready' | 'failed' | 'expired'
  size_bytes: number
  error: string | null
  created_at: string
  expires_at: string
}

async function problem(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as {
      detail?: string
      title?: string
      errors?: { field: string; message: string }[]
    }
    if (body.errors?.length) {
      return body.errors.map((item) => item.message).join(' · ')
    }
    return body.detail || body.title || 'La operación falló.'
  } catch {
    return 'La operación falló.'
  }
}

function jsonHeaders(): HeadersInit {
  return { 'Content-Type': 'application/json' }
}

export function useDashboards() {
  const auth = useAuth()
  return useQuery({
    queryKey: ['analytics', 'dashboards'],
    queryFn: async () => {
      const response = await auth.request('/api/v1/analytics/dashboards')
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Dashboard[]
    },
  })
}

export function useDashboard(dashboardId: string | undefined) {
  const auth = useAuth()
  return useQuery({
    queryKey: ['analytics', 'dashboard', dashboardId],
    enabled: Boolean(dashboardId),
    queryFn: async () => {
      const response = await auth.request(`/api/v1/analytics/dashboards/${dashboardId}`)
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as { dashboard: Dashboard; widgets: Widget[] }
    },
  })
}

export function useCreateDashboard() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const response = await auth.request('/api/v1/analytics/dashboards', {
        method: 'POST',
        headers: jsonHeaders(),
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Dashboard
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['analytics', 'dashboards'] })
    },
  })
}

export function useUpdateDashboard(dashboardId: string | undefined) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const response = await auth.request(`/api/v1/analytics/dashboards/${dashboardId}`, {
        method: 'PATCH',
        headers: jsonHeaders(),
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Dashboard
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['analytics'] })
    },
  })
}

export function useAddWidget(dashboardId: string | undefined) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const response = await auth.request(
        `/api/v1/analytics/dashboards/${dashboardId}/widgets`,
        { method: 'POST', headers: jsonHeaders(), body: JSON.stringify(body) },
      )
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Widget
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['analytics'] })
    },
  })
}

export function useUpdateWidget(dashboardId: string | undefined) {
  void dashboardId
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      widgetId,
      body,
    }: {
      widgetId: string
      body: Record<string, unknown>
    }) => {
      const response = await auth.request(`/api/v1/analytics/widgets/${widgetId}`, {
        method: 'PATCH',
        headers: jsonHeaders(),
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Widget
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['analytics'] })
    },
  })
}

export function useDeleteWidget(dashboardId: string | undefined) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (widgetId: string) => {
      const response = await auth.request(`/api/v1/analytics/widgets/${widgetId}`, {
        method: 'DELETE',
      })
      if (!response.ok) throw new Error(await problem(response))
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['analytics', 'dashboard', dashboardId] })
    },
  })
}

export function usePreviewWidget() {
  const auth = useAuth()
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const response = await auth.request('/api/v1/analytics/preview', {
        method: 'POST',
        headers: jsonHeaders(),
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as WidgetResult
    },
  })
}

export function useDashboardData(dashboardId: string | undefined, filters: string[] = []) {
  const auth = useAuth()
  const params = new URLSearchParams()
  for (const filter of filters) params.append('filter', filter)
  return useQuery({
    queryKey: ['analytics', 'data', dashboardId, params.toString()],
    enabled: Boolean(dashboardId),
    queryFn: async () => {
      const query = params.toString()
      const response = await auth.request(
        `/api/v1/analytics/dashboards/${dashboardId}/data${query ? `?${query}` : ''}`,
      )
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as DashboardData
    },
  })
}

export function usePublishDashboard(dashboardId: string | undefined) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const response = await auth.request(
        `/api/v1/analytics/dashboards/${dashboardId}/publish`,
        { method: 'POST' },
      )
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Dashboard
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['analytics'] })
    },
  })
}

export function useArchiveDashboard(dashboardId: string | undefined) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const response = await auth.request(
        `/api/v1/analytics/dashboards/${dashboardId}/archive`,
        { method: 'POST' },
      )
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Dashboard
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['analytics'] })
    },
  })
}

export function useRequestExport(dashboardId: string | undefined) {
  const auth = useAuth()
  return useMutation({
    mutationFn: async (body: { format: 'csv' | 'pdf'; widget_id?: string; filters?: string[] }) => {
      const response = await auth.request(
        `/api/v1/analytics/dashboards/${dashboardId}/exports`,
        { method: 'POST', headers: jsonHeaders(), body: JSON.stringify(body) },
      )
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as ExportJob
    },
  })
}

export async function downloadExport(
  request: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
  exportId: string,
  filename: string,
) {
  const response = await request(`/api/v1/analytics/exports/${exportId}/download`)
  if (!response.ok) throw new Error(await problem(response))
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function usePublicDashboard(slug: string | undefined) {
  return useQuery({
    queryKey: ['analytics', 'public', slug],
    enabled: Boolean(slug),
    queryFn: async () => {
      const response = await fetch(`/api/v1/public/analytics/dashboards/${slug}`)
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as DashboardData
    },
  })
}
