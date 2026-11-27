import createClient from 'openapi-fetch'
import type { paths } from './schema'

export const api = createClient<paths>({
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? '',
  credentials: 'include',
})

api.use({
  onRequest({ request }) {
    if (typeof window !== 'undefined') {
      const token = window.sessionStorage.getItem('nexo.impersonation_token')
      if (token) {
        request.headers.set('X-Impersonation-Token', token)
      }
    }
    return request
  },
})
