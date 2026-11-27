import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { components } from '@/shared/api/schema'
import { useAuth } from '@/features/auth/auth-context'

export type Connector = components['schemas']['ConnectorResponse']
export type ConnectorRun = components['schemas']['ConnectorRunResponse']
export type ConnectorTest = components['schemas']['ConnectorTestResponse']

async function problem(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as {
      detail?: string
      title?: string
      errors?: { message: string; field: string }[]
    }
    if (body.errors?.length) {
      return body.errors.map((item) => `${item.field}: ${item.message}`).join(' · ')
    }
    return body.detail || body.title || 'La operación falló.'
  } catch {
    return 'La operación falló.'
  }
}

export function useConnectors() {
  const auth = useAuth()
  return useQuery({
    queryKey: ['connectors'],
    queryFn: async () => {
      const response = await auth.request('/api/v1/connectors')
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Connector[]
    },
  })
}

export function useCreateConnector() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const response = await auth.request('/api/v1/connectors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Connector
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['connectors'] })
    },
  })
}

export function useUpdateConnector() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: Record<string, unknown> }) => {
      const response = await auth.request(`/api/v1/connectors/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Connector
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['connectors'] })
    },
  })
}

export function useDeleteConnector() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const response = await auth.request(`/api/v1/connectors/${id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error(await problem(response))
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['connectors'] })
    },
  })
}

export function useTestConnectorPayload() {
  const auth = useAuth()
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const response = await auth.request('/api/v1/connectors/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as ConnectorTest
    },
  })
}

export function useTestSavedConnector() {
  const auth = useAuth()
  return useMutation({
    mutationFn: async (id: string) => {
      const response = await auth.request(`/api/v1/connectors/${id}/test`, {
        method: 'POST',
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as ConnectorTest
    },
  })
}

export function useRunConnector() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const response = await auth.request(`/api/v1/connectors/${id}/run`, {
        method: 'POST',
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as ConnectorRun
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['connectors'] })
      void queryClient.invalidateQueries({ queryKey: ['connector-runs'] })
    },
  })
}

export function useConnectorRuns(connectorId: string | null) {
  const auth = useAuth()
  return useQuery({
    queryKey: ['connector-runs', connectorId],
    enabled: Boolean(connectorId),
    queryFn: async () => {
      const response = await auth.request(`/api/v1/connectors/${connectorId}/runs`)
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as ConnectorRun[]
    },
  })
}
