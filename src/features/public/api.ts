import { useQuery } from '@tanstack/react-query'

export interface PublicBranding {
  name: string
  logo_url: string | null
  primary_color: string
  accent_color: string
  favicon_url: string | null
}

export interface PublicCategory {
  id: string
  key: string
  name: string
}

export interface PublicDatasetCard {
  id: string
  slug: string
  name: string
  description: string
  license: string
  tags: string[]
  dcat: Record<string, unknown>
  updated_at: string | null
  version: number
  field_count: number
}

export interface PublicDatasetDetail {
  dataset: {
    id: string
    slug: string
    name: string
    description: string
    license: string
    tags: string[]
    dcat: Record<string, unknown>
    updated_at: string | null
  }
  version: number
  schema: {
    fields: {
      name: string
      label: string
      type: string
      masking?: string
      geo_role?: string | null
    }[]
  }
  record_count: number
}

export interface PublicDashboard {
  id: string
  slug: string
  title: string
  description: string
  updated_at: string
  widget_count: number
  version: number
  visibility: string
  status: string
}

export interface PublicPortal {
  datasets: PublicDatasetCard[]
  dashboards: PublicDashboard[]
  dataset_total: number
  dashboard_total: number
  categories: PublicCategory[]
  legal: { privacy: string; terms: string; contact: string }
  tenant: { slug: string; name: string; branding: PublicBranding }
}

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: string; title?: string }
    return body.detail || body.title || 'La operación falló.'
  } catch {
    return 'La operación falló.'
  }
}

async function publicJson<T>(path: string): Promise<T> {
  const response = await fetch(path, { credentials: 'same-origin' })
  if (!response.ok) throw new Error(await readError(response))
  return (await response.json()) as T
}

export function usePublicPortal() {
  return useQuery({
    queryKey: ['public', 'portal'],
    queryFn: () => publicJson<PublicPortal>('/api/v1/public/portal'),
  })
}

export function usePublicCatalog(params: {
  q?: string
  tag?: string
  categoryId?: string
  page?: number
  pageSize?: number
}) {
  const query = new URLSearchParams()
  if (params.q) query.set('q', params.q)
  if (params.tag) query.set('tag', params.tag)
  if (params.categoryId) query.set('category_id', params.categoryId)
  query.set('limit', String(params.pageSize ?? 12))
  query.set('offset', String(((params.page ?? 1) - 1) * (params.pageSize ?? 12)))
  return useQuery({
    queryKey: ['public', 'catalog', query.toString()],
    queryFn: () =>
      publicJson<{ items: PublicDatasetCard[]; total: number }>(
        `/api/v1/public/catalog/datasets?${query.toString()}`,
      ),
  })
}

export function usePublicDataset(datasetId: string | undefined) {
  return useQuery({
    queryKey: ['public', 'dataset', datasetId],
    enabled: Boolean(datasetId),
    queryFn: () => publicJson<PublicDatasetDetail>(`/api/v1/public/datasets/${datasetId}`),
  })
}

export function usePublicDashboards() {
  return useQuery({
    queryKey: ['public', 'dashboards'],
    queryFn: () => publicJson<PublicDashboard[]>('/api/v1/public/analytics/dashboards'),
  })
}

export function publicExportUrl(datasetId: string, format: string, filters: string[] = []) {
  const params = new URLSearchParams({ format })
  for (const filter of filters) params.append('filter', filter)
  return `/api/v1/public/datasets/${datasetId}/export?${params.toString()}`
}

export async function downloadPublicDataset(
  datasetId: string,
  format: string,
  filters: string[] = [],
) {
  const response = await fetch(publicExportUrl(datasetId, format, filters))
  if (!response.ok) throw new Error(await readError(response))
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `dataset.${format === 'shapefile' ? 'zip' : format}`
  link.click()
  URL.revokeObjectURL(url)
}
