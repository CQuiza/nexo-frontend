import { useMutation, useQuery } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/auth-context'

export interface GisLayer {
  dataset_id: string
  name: string
  slug: string
  version: number
  geometry_type: string
  tiles_url: string
  token: string | null
  bbox: [number, number, number, number] | null
  layers: Record<string, unknown>[]
  legend: { label: string; color: string }[]
  popup_fields: { name: string; label: string; masking: string }[]
  attribution: string
  opacity: number
}

export type AnalysisItem = {
  id: string
  attributes: Record<string, unknown>
  geometry: Record<string, unknown> | null
  distance_m?: number
}

export interface AnalysisResult {
  count?: number
  items?: AnalysisItem[]
  area?: number
  perimeter?: number
  crs?: string
  limit?: number
}

async function problem(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: string; title?: string }
    return body.detail || body.title || 'La operación falló.'
  } catch {
    return 'La operación falló.'
  }
}

export function useGisLayers(publicMode = false) {
  const auth = useAuth()
  return useQuery({
    queryKey: ['gis', 'layers', publicMode],
    queryFn: async () => {
      const response = publicMode
        ? await fetch('/api/v1/public/gis/layers')
        : await auth.request('/api/v1/gis/layers')
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as GisLayer[]
    },
  })
}

export function useAreaAnalysis() {
  const auth = useAuth()
  return useMutation({
    mutationFn: async (geometry: Record<string, unknown>) => {
      const response = await auth.request('/api/v1/gis/analysis/area', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ geometry }),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as AnalysisResult
    },
  })
}

export function useWithinAnalysis() {
  const auth = useAuth()
  return useMutation({
    mutationFn: async ({
      datasetId,
      geometry,
    }: {
      datasetId: string
      geometry: Record<string, unknown>
    }) => {
      const response = await auth.request(
        `/api/v1/gis/datasets/${datasetId}/analysis/within`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ geometry, limit: 200 }),
        },
      )
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as AnalysisResult
    },
  })
}

export async function downloadLayerExport(
  request: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
  datasetId: string,
  format: string,
  filters: string[],
  bbox: string | null,
) {
  const params = new URLSearchParams({ format })
  for (const filter of filters) params.append('filter', filter)
  if (bbox) params.set('bbox', bbox)
  const response = await request(
    `/api/v1/gis/datasets/${datasetId}/export?${params.toString()}`,
  )
  if (!response.ok) throw new Error(await problem(response))
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `capa.${format === 'shapefile' ? 'zip' : format}`
  link.click()
  URL.revokeObjectURL(url)
}

export function useGisSchemas() {
  const auth = useAuth()
  return useQuery({
    queryKey: ['gis', 'schemas'],
    queryFn: async () => {
      const response = await auth.request('/api/v1/gis/layers')
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as GisLayer[]
    },
  })
}
