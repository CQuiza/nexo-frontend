import { useQuery } from '@tanstack/react-query'
import { api } from '@/shared/api/client'

export function useTenant() {
  return useQuery({
    queryKey: ['tenant'],
    queryFn: async () => {
      const { data, error } = await api.GET('/api/v1/tenant')
      if (error) {
        throw new Error('No se pudo cargar el tenant actual')
      }
      return data
    },
    retry: false,
  })
}
