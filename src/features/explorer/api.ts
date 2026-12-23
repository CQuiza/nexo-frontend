import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/auth-context'
import type {
  ExplorerAnalysis,
  ExplorerCatalog,
  ExplorerMetadata,
  ThematicSpec,
} from './spec'

async function problem(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: string; title?: string }
    return body.detail || body.title || 'La operación falló.'
  } catch {
    return 'La operación falló.'
  }
}

export function useExplorerCatalog() {
  const auth = useAuth()
  return useQuery({
    queryKey: ['explorer', 'catalog'],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const response = await auth.request('/api/v1/explorer/catalog')
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as ExplorerCatalog
    },
  })
}

export function useExplorerMetadata(datasetId: string | null) {
  const auth = useAuth()
  return useQuery({
    queryKey: ['explorer', 'metadata', datasetId],
    enabled: Boolean(datasetId),
    queryFn: async () => {
      const response = await auth.request(
        `/api/v1/explorer/datasets/${datasetId}/metadata`,
      )
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as ExplorerMetadata
    },
  })
}

export function useExplorerAnalysis(datasetId: string | null, spec: ThematicSpec | null) {
  const auth = useAuth()
  return useQuery({
    queryKey: ['explorer', 'analyze', datasetId, spec ? JSON.stringify(spec) : null],
    enabled: Boolean(datasetId && spec),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const response = await auth.request(
        `/api/v1/explorer/datasets/${datasetId}/thematic/analyze`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(spec),
        },
      )
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as ExplorerAnalysis
    },
  })
}

export function useAnalyzeSpec() {
  const auth = useAuth()
  return useMutation({
    mutationFn: async ({
      datasetId,
      spec,
    }: {
      datasetId: string
      spec: ThematicSpec
    }) => {
      const response = await auth.request(
        `/api/v1/explorer/datasets/${datasetId}/thematic/analyze`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(spec),
        },
      )
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as ExplorerAnalysis
    },
  })
}
