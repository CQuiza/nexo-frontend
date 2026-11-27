import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { components } from '@/shared/api/schema'
import { useAuth } from '@/features/auth/auth-context'

export type RecordItem = components['schemas']['RecordResponse']
export type RecordPage = components['schemas']['RecordPageResponse']
export type RecordRevision = components['schemas']['RevisionResponse']

export interface RecordQuery {
  q: string
  filters: string[]
  sort: string
  cursor?: string
  limit: number
}

async function problem(response: Response): Promise<{ message: string; errors: Record<string, string> }> {
  try {
    const body = (await response.json()) as {
      detail?: string
      title?: string
      errors?: { field: string; message: string }[]
    }
    const errors: Record<string, string> = {}
    for (const item of body.errors ?? []) {
      errors[item.field] = item.message
    }
    return {
      message: body.detail || body.title || 'La operación falló.',
      errors,
    }
  } catch {
    return { message: 'La operación falló.', errors: {} }
  }
}

export class RecordApiError extends Error {
  errors: Record<string, string>

  constructor(message: string, errors: Record<string, string>) {
    super(message)
    this.errors = errors
  }
}

export function useRecords(datasetId: string | undefined, query: RecordQuery) {
  const auth = useAuth()
  const params = new URLSearchParams()
  if (query.q) params.set('q', query.q)
  if (query.sort) params.set('sort', query.sort)
  if (query.cursor) params.set('cursor', query.cursor)
  params.set('limit', String(query.limit))
  params.set('include_total', 'true')
  for (const filter of query.filters) params.append('filter', filter)
  return useQuery({
    queryKey: ['records', datasetId, params.toString()],
    enabled: Boolean(datasetId),
    queryFn: async () => {
      const response = await auth.request(
        `/api/v1/catalog/datasets/${datasetId}/records?${params.toString()}`,
      )
      if (!response.ok) {
        const issue = await problem(response)
        throw new RecordApiError(issue.message, issue.errors)
      }
      return (await response.json()) as RecordPage
    },
  })
}

export function useCreateRecord(datasetId: string | undefined) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: {
      attributes: Record<string, unknown>
      geometry: Record<string, unknown> | null
    }) => {
      const response = await auth.request(
        `/api/v1/catalog/datasets/${datasetId}/records`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        },
      )
      if (!response.ok) {
        const issue = await problem(response)
        throw new RecordApiError(issue.message, issue.errors)
      }
      return (await response.json()) as RecordItem
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['records', datasetId] })
      void queryClient.invalidateQueries({ queryKey: ['catalog', 'dataset', datasetId] })
    },
  })
}

export function useUpdateRecord(datasetId: string | undefined) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      recordId,
      attributes,
      geometry,
      expectedRevision,
    }: {
      recordId: string
      attributes: Record<string, unknown>
      geometry: Record<string, unknown> | null
      expectedRevision: number
    }) => {
      const response = await auth.request(`/api/v1/records/${recordId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attributes,
          geometry,
          expected_revision: expectedRevision,
        }),
      })
      if (!response.ok) {
        const issue = await problem(response)
        throw new RecordApiError(issue.message, issue.errors)
      }
      return (await response.json()) as RecordItem
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['records', datasetId] })
    },
  })
}

export function useDeleteRecord(datasetId: string | undefined) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ recordId, revision }: { recordId: string; revision: number }) => {
      const response = await auth.request(
        `/api/v1/records/${recordId}?expected_revision=${revision}`,
        { method: 'DELETE' },
      )
      if (!response.ok) {
        const issue = await problem(response)
        throw new RecordApiError(issue.message, issue.errors)
      }
      return (await response.json()) as RecordItem
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['records', datasetId] })
    },
  })
}

export function useRecordHistory(datasetId: string | undefined, recordId: string | null) {
  const auth = useAuth()
  return useQuery({
    queryKey: ['records', datasetId, 'history', recordId],
    enabled: Boolean(recordId),
    queryFn: async () => {
      const response = await auth.request(`/api/v1/records/${recordId}/revisions`)
      if (!response.ok) {
        const issue = await problem(response)
        throw new RecordApiError(issue.message, issue.errors)
      }
      return (await response.json()) as RecordRevision[]
    },
  })
}
