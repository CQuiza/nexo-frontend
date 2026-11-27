import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { components } from '@/shared/api/schema'
import { useAuth } from '@/features/auth/auth-context'

export type Dependency = components['schemas']['DependencyResponse']
export type Role = components['schemas']['RoleResponse']
export type Permission = components['schemas']['PermissionResponse']

async function problem(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: string; title?: string }
    return body.detail || body.title || 'La operación falló.'
  } catch {
    return 'La operación falló.'
  }
}

export function useDependencies() {
  const auth = useAuth()
  return useQuery({
    queryKey: ['organization', 'dependencies'],
    queryFn: async () => {
      const response = await auth.request('/api/v1/organization/dependencies')
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Dependency[]
    },
  })
}

export function useCreateDependency() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: {
      slug: string
      name: string
      parent_id: string | null
    }) => {
      const response = await auth.request('/api/v1/organization/dependencies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Dependency
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['organization', 'dependencies'] })
    },
  })
}

export function useUpdateDependency() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      ...body
    }: {
      id: string
      name?: string
      parent_id?: string | null
      active?: boolean
    }) => {
      const response = await auth.request(`/api/v1/organization/dependencies/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Dependency
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['organization', 'dependencies'] })
    },
  })
}

export function useDeleteDependency() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const response = await auth.request(`/api/v1/organization/dependencies/${id}`, {
        method: 'DELETE',
      })
      if (!response.ok) throw new Error(await problem(response))
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['organization', 'dependencies'] })
    },
  })
}

export function useRoles() {
  const auth = useAuth()
  return useQuery({
    queryKey: ['organization', 'roles'],
    queryFn: async () => {
      const response = await auth.request('/api/v1/organization/roles')
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Role[]
    },
  })
}

export function usePermissions() {
  const auth = useAuth()
  return useQuery({
    queryKey: ['organization', 'permissions'],
    queryFn: async () => {
      const response = await auth.request('/api/v1/organization/permissions')
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Permission[]
    },
  })
}

export function useCreateRole() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: {
      key: string
      name: string
      description: string
      permissions: string[]
    }) => {
      const response = await auth.request('/api/v1/organization/roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Role
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['organization', 'roles'] })
    },
  })
}

export function useUpdateRolePermissions() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ roleId, permissions }: { roleId: string; permissions: string[] }) => {
      const response = await auth.request(
        `/api/v1/organization/roles/${roleId}/permissions`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ permissions }),
        },
      )
      if (!response.ok) throw new Error(await problem(response))
      return (await response.json()) as Role
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['organization', 'roles'] })
    },
  })
}
