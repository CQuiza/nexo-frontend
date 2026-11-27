import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { components } from '@/shared/api/schema'
import { useAuth } from '@/features/auth/auth-context'

export type IngestionJob = components['schemas']['JobResponse']

async function problem(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as {
      detail?: string
      title?: string
      errors?: { field: string; message: string }[]
    }
    if (body.errors?.length) {
      return body.errors.map((item) => `${item.field}: ${item.message}`).join(' · ')
    }
    return body.detail || body.title || 'La operación falló.'
  } catch {
    return 'La operación falló.'
  }
}

export function useJob(datasetId: string | undefined, jobId: string | null) {
  const auth = useAuth()
  return useQuery({
    queryKey: ['ingestion', 'job', datasetId, jobId],
    enabled: Boolean(jobId),
    queryFn: async () => {
      const response = await auth.request(`/api/v1/ingestion/jobs/${jobId}`)
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as IngestionJob
    },
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status === 'queued' || status === 'running' ? 2000 : false
    },
  })
}

export function useIngestionJobs(datasetId?: string) {
  const auth = useAuth()
  const params = datasetId ? `?dataset_id=${encodeURIComponent(datasetId)}` : ''
  return useQuery({
    queryKey: ['ingestion', 'jobs', datasetId ?? 'all'],
    queryFn: async () => {
      const response = await auth.request(`/api/v1/ingestion/jobs${params}`)
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as IngestionJob[]
    },
    refetchInterval: (query) => {
      const jobs = query.state.data as IngestionJob[] | undefined
      return jobs?.some((job) => job.status === 'queued' || job.status === 'running')
        ? 3000
        : false
    },
  })
}

export function useCreateAndUpload(datasetId: string | undefined) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (file: File) => {
      const created = await auth.request('/api/v1/ingestion/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataset_id: datasetId,
          filename: file.name,
          size_bytes: file.size,
          content_type: file.type,
        }),
      })
      if (!created.ok) throw new Error(await problem(created))
      const payload = (await created.json()) as {
        job: IngestionJob
        upload_url: string
      }
      const upload = await auth.request(
        `/api/v1/ingestion/jobs/${payload.job.id}/upload`,
        {
          method: 'PUT',
          headers: { 'Content-Type': file.type || 'application/octet-stream' },
          body: file,
        },
      )
      if (!upload.ok) throw new Error(await problem(upload))
      const confirmed = await auth.request(
        `/api/v1/ingestion/jobs/${payload.job.id}/confirm`,
        { method: 'POST' },
      )
      if (!confirmed.ok) throw new Error(await problem(confirmed))
      return (await confirmed.json()) as IngestionJob
    },
    onSuccess: (job) => {
      void queryClient.invalidateQueries({ queryKey: ['ingestion', 'job', datasetId, job.id] })
    },
  })
}

export function useSaveMapping(datasetId: string | undefined) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ jobId, mapping }: { jobId: string; mapping: Record<string, unknown> }) => {
      const response = await auth.request(`/api/v1/ingestion/jobs/${jobId}/mapping`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mapping }),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as IngestionJob
    },
    onSuccess: (job) => {
      void queryClient.invalidateQueries({ queryKey: ['ingestion', 'job', datasetId, job.id] })
    },
  })
}

export function useStageJob(datasetId: string | undefined) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (jobId: string) => {
      const response = await auth.request(`/api/v1/ingestion/jobs/${jobId}/stage`, {
        method: 'POST',
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as IngestionJob
    },
    onSuccess: (job) => {
      void queryClient.invalidateQueries({ queryKey: ['ingestion', 'job', datasetId, job.id] })
    },
  })
}

export function useCancelJob(datasetId: string | undefined) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (jobId: string) => {
      const response = await auth.request(`/api/v1/ingestion/jobs/${jobId}/cancel`, {
        method: 'POST',
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as IngestionJob
    },
    onSuccess: (job) => {
      void queryClient.invalidateQueries({ queryKey: ['ingestion', 'job', datasetId, job.id] })
      void queryClient.invalidateQueries({ queryKey: ['ingestion', 'jobs'] })
    },
  })
}

export async function downloadErrors(
  request: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
  jobId: string,
) {
  const response = await request(`/api/v1/ingestion/jobs/${jobId}/errors.csv`)
  if (!response.ok) throw new Error(await problem(response))
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'errores-ingesta.csv'
  link.click()
  URL.revokeObjectURL(url)
}
