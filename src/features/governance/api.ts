import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { components } from '@/shared/api/schema'
import { useAuth } from '@/features/auth/auth-context'

export type Changeset = components['schemas']['ChangesetResponse']
export type ChangesetDetail = components['schemas']['ChangesetDetailResponse']
export type DiffResponse = components['schemas']['DiffResponse']
export type DiffItem = components['schemas']['DiffItem']
export type Comment = components['schemas']['CommentResponse']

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

export function useChangesets(filters: {
  datasetId?: string
  status?: string
  limit?: number
  offset?: number
}) {
  const auth = useAuth()
  const params = new URLSearchParams()
  if (filters.datasetId) params.set('dataset_id', filters.datasetId)
  if (filters.status) params.set('status', filters.status)
  params.set('limit', String(filters.limit ?? 50))
  params.set('offset', String(filters.offset ?? 0))
  return useQuery({
    queryKey: ['governance', 'changesets', params.toString()],
    queryFn: async () => {
      const response = await auth.request(`/api/v1/governance/changesets?${params.toString()}`)
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as components['schemas']['ChangesetListResponse']
    },
  })
}

export function useChangeset(changesetId: string | undefined) {
  const auth = useAuth()
  return useQuery({
    queryKey: ['governance', 'changeset', changesetId],
    enabled: Boolean(changesetId),
    queryFn: async () => {
      const response = await auth.request(`/api/v1/governance/changesets/${changesetId}`)
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as ChangesetDetail
    },
  })
}

export function useDiff(changesetId: string | undefined, offset = 0, limit = 50) {
  const auth = useAuth()
  return useQuery({
    queryKey: ['governance', 'diff', changesetId, offset, limit],
    enabled: Boolean(changesetId),
    queryFn: async () => {
      const response = await auth.request(
        `/api/v1/governance/changesets/${changesetId}/diff?offset=${offset}&limit=${limit}`,
      )
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as DiffResponse
    },
  })
}

function useTransition(changesetId: string | undefined, action: string, body?: unknown) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload?: unknown) => {
      const response = await auth.request(
        `/api/v1/governance/changesets/${changesetId}/${action}`,
        {
          method: 'POST',
          headers: body || payload ? { 'Content-Type': 'application/json' } : undefined,
          body: body || payload ? JSON.stringify(body ?? payload) : undefined,
        },
      )
      if (!response.ok) throw new Error(await problem(response))
      return response.json()
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['governance'] })
      void queryClient.invalidateQueries({ queryKey: ['catalog'] })
      void queryClient.invalidateQueries({ queryKey: ['records'] })
    },
  })
}

export function useSubmitChangeset(id: string | undefined) {
  return useTransition(id, 'submit')
}

export function useStartReview(id: string | undefined) {
  return useTransition(id, 'review')
}

export function useApproveChangeset(id: string | undefined) {
  return useTransition(id, 'approve')
}

export function useRejectChangeset(id: string | undefined) {
  return useTransition(id, 'reject')
}

export function useRebaseChangeset(id: string | undefined) {
  return useTransition(id, 'rebase')
}

export function useReopenChangeset(id: string | undefined) {
  return useTransition(id, 'reopen')
}

export function useCancelChangeset(id: string | undefined) {
  return useTransition(id, 'cancel')
}

export function usePublishChangeset(id: string | undefined) {
  return useTransition(id, 'publish')
}

export function useAddComment(changesetId: string | undefined) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: string) => {
      const response = await auth.request(
        `/api/v1/governance/changesets/${changesetId}/comments`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ body }),
        },
      )
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Comment
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['governance', 'changeset', changesetId] })
    },
  })
}

export function useDatasetVersions(datasetId: string | null) {
  const auth = useAuth()
  return useQuery({
    queryKey: ['governance', 'versions', datasetId],
    enabled: Boolean(datasetId),
    queryFn: async () => {
      const response = await auth.request(`/api/v1/catalog/datasets/${datasetId}/versions`)
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as components['schemas']['VersionSummary'][]
    },
  })
}

export function useRollback() {
  const auth = useAuth()
  return useMutation({
    mutationFn: async ({
      datasetId,
      targetVersionId,
      reason,
      emergency,
    }: {
      datasetId: string
      targetVersionId: string
      reason: string
      emergency: boolean
    }) => {
      const response = await auth.request(`/api/v1/governance/datasets/${datasetId}/rollback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_version_id: targetVersionId,
          reason,
          emergency,
        }),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as ChangesetDetail
    },
  })
}
