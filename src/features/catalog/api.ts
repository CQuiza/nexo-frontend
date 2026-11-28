import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { components } from '@/shared/api/schema'
import { useAuth } from '@/features/auth/auth-context'

export type Dataset = components['schemas']['DatasetResponse']
export type CatalogItem = components['schemas']['CatalogItemResponse']
export type CatalogList = components['schemas']['CatalogListResponse']
export type Category = components['schemas']['CategoryResponse']
export type DatasetDetail = components['schemas']['DatasetDetailResponse']
export type DatasetVersion = components['schemas']['VersionResponse']
export type VersionSummary = components['schemas']['VersionSummary']
export type DatasetField = components['schemas']['FieldResponse']
export type SchemaValidation = components['schemas']['SchemaValidateResponse']

export interface FieldSpec {
  name: string
  label: string
  type: string
  required: boolean
  is_public: boolean
  masking: string
  help: string
  default: string | number | boolean | null
  options: { value: string; label: string }[]
  validation: Record<string, unknown>
  relation: { dataset_id: string; display_field: string; allow_multiple: boolean } | null
  geo_role: string | null
  dimension: '2d' | '3d'
  searchable: boolean
  sortable: boolean
  filterable: boolean
  aggregatable: boolean
}

export interface SchemaDraft {
  fields: FieldSpec[]
  unique_key: string[]
  upsert_mode: string
  evolution: Record<string, unknown>
}

export function emptyField(): FieldSpec {
  return {
    name: '',
    label: '',
    type: 'string',
    required: false,
    is_public: false,
    masking: 'none',
    help: '',
    default: null,
    options: [],
    validation: {},
    relation: null,
    geo_role: null,
    dimension: '2d',
    searchable: false,
    sortable: false,
    filterable: false,
    aggregatable: false,
  }
}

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

export function useCategories() {
  const auth = useAuth()
  return useQuery({
    queryKey: ['catalog', 'categories'],
    queryFn: async () => {
      const response = await auth.request('/api/v1/catalog/categories')
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Category[]
    },
  })
}

export function useCatalog(filters: {
  q?: string
  status?: string
  visibility?: string
  dependencyId?: string
  categoryId?: string
}) {
  const auth = useAuth()
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.status) params.set('status', filters.status)
  if (filters.visibility) params.set('visibility', filters.visibility)
  if (filters.dependencyId) params.set('dependency_id', filters.dependencyId)
  if (filters.categoryId) params.set('category_id', filters.categoryId)
  return useQuery({
    queryKey: ['catalog', 'datasets', params.toString()],
    queryFn: async () => {
      const query = params.toString()
      const response = await auth.request(
        `/api/v1/catalog/datasets${query ? `?${query}` : ''}`,
      )
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as CatalogList
    },
  })
}

export function useDataset(datasetId: string | undefined) {
  const auth = useAuth()
  return useQuery({
    queryKey: ['catalog', 'dataset', datasetId],
    enabled: Boolean(datasetId),
    queryFn: async () => {
      const response = await auth.request(`/api/v1/catalog/datasets/${datasetId}`)
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as DatasetDetail
    },
  })
}

export function useCreateDataset() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const response = await auth.request('/api/v1/catalog/datasets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as {
        dataset: Dataset
        draft_version: DatasetVersion
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['catalog', 'datasets'] })
    },
  })
}

export function useUpdateDataset(datasetId: string | undefined) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const response = await auth.request(`/api/v1/catalog/datasets/${datasetId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Dataset
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['catalog'] })
    },
  })
}

export function useArchiveDataset(datasetId: string | undefined) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const response = await auth.request(`/api/v1/catalog/datasets/${datasetId}`, {
        method: 'DELETE',
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Dataset
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['catalog'] })
    },
  })
}

export function useCreateVersion(datasetId: string | undefined) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const response = await auth.request(`/api/v1/catalog/datasets/${datasetId}/versions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as DatasetVersion
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['catalog'] })
    },
  })
}

export function useDiscardVersion() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (versionId: string) => {
      const response = await auth.request(`/api/v1/catalog/versions/${versionId}`, {
        method: 'DELETE',
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as VersionSummary
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['catalog'] })
    },
  })
}

export function useSaveSchema(datasetId: string | undefined) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ versionId, schema }: { versionId: string; schema: unknown }) => {
      const response = await auth.request(`/api/v1/catalog/versions/${versionId}/schema`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schema }),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as {
        version: DatasetVersion
        fields: DatasetField[]
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['catalog', 'dataset', datasetId] })
      void queryClient.invalidateQueries({ queryKey: ['catalog', 'datasets'] })
    },
  })
}

export function useValidateSchema(datasetId: string | undefined) {
  const auth = useAuth()
  return useMutation({
    mutationFn: async ({ schema, baseVersionId }: { schema: unknown; baseVersionId?: string }) => {
      const response = await auth.request('/api/v1/catalog/schema/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schema,
          dataset_id: datasetId ?? null,
          base_version_id: baseVersionId ?? null,
        }),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as SchemaValidation
    },
  })
}

export function usePublishVersion() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (versionId: string) => {
      const response = await auth.request(
        `/api/v1/catalog/versions/${versionId}/publish`,
        { method: 'POST' },
      )
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as DatasetDetail
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['catalog'] })
    },
  })
}
