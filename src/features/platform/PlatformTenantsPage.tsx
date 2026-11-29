import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, Download, LogIn, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '@/shared/api/client'
import type { components } from '@/shared/api/schema'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { Input } from '@/shared/ui/Input'
import { Spinner } from '@/shared/ui/Spinner'
import { Table } from '@/shared/ui/Table'
import { useToast } from '@/shared/ui/toast-context'
import { usePlatformAuth } from '@/features/auth/auth-context'

type Tenant = components['schemas']['TenantResponse']
type TenantCreate = components['schemas']['TenantCreateRequest']

function problemMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'detail' in error) {
    return String((error as { detail?: unknown }).detail)
  }
  return 'La operación no se pudo completar.'
}

function statusClass(status: Tenant['status']): string {
  if (status === 'active') return 'bg-success/10 text-success'
  if (status === 'suspended') return 'bg-amber-50 text-amber-700'
  return 'bg-navy-100 text-navy-500'
}

export function PlatformTenantsPage() {
  const [slug, setSlug] = useState('')
  const [name, setName] = useState('')
  const [domain, setDomain] = useState('')
  const [impersonating, setImpersonating] = useState(
    () => Boolean(window.sessionStorage.getItem('nexo.impersonation_token')),
  )
  const queryClient = useQueryClient()
  const { pushToast } = useToast()
  const platformAuth = usePlatformAuth()
  const platformToken = platformAuth.accessToken
  const authHeaders: HeadersInit = platformToken
    ? { Authorization: `Bearer ${platformToken}` }
    : {}
  const hasAuth = Boolean(platformToken)

  const tenantsQuery = useQuery({
    queryKey: ['platform-tenants', platformToken],
    queryFn: async () => {
      const { data, error } = await api.GET('/api/v1/platform/tenants', {
        headers: authHeaders,
        params: { query: { limit: 50, offset: 0 } },
      })
      if (error) throw new Error(problemMessage(error))
      return data
    },
    enabled: hasAuth,
    retry: false,
  })

  const createMutation = useMutation({
    mutationFn: async (payload: TenantCreate) => {
      const { data, error } = await api.POST('/api/v1/platform/tenants', {
        headers: authHeaders,
        body: payload,
      })
      if (error) throw new Error(problemMessage(error))
      return data
    },
    onSuccess: (tenant) => {
      setSlug('')
      setName('')
      setDomain('')
      pushToast({
        title: 'Tenant creado',
        description: tenant?.name,
        variant: 'success',
      })
      queryClient.invalidateQueries({ queryKey: ['platform-tenants'] })
    },
    onError: (error) => {
      pushToast({ title: 'No se pudo crear', description: error.message, variant: 'error' })
    },
  })

  const statusMutation = useMutation({
    mutationFn: async ({
      tenantId,
      action,
    }: {
      tenantId: string
      action: 'suspend' | 'activate' | 'archive'
    }) => {
      const path = { tenant_id: tenantId }
      if (action === 'suspend') {
        const { error } = await api.POST(
          '/api/v1/platform/tenants/{tenant_id}/suspend',
          { headers: authHeaders, params: { path }, body: { reason: 'Consola de plataforma' } },
        )
        if (error) throw new Error(problemMessage(error))
      } else if (action === 'activate') {
        const { error } = await api.POST(
          '/api/v1/platform/tenants/{tenant_id}/activate',
          { headers: authHeaders, params: { path } },
        )
        if (error) throw new Error(problemMessage(error))
      } else {
        const { error } = await api.POST(
          '/api/v1/platform/tenants/{tenant_id}/archive',
          { headers: authHeaders, params: { path }, body: { reason: 'Consola de plataforma' } },
        )
        if (error) throw new Error(problemMessage(error))
      }
    },
    onSuccess: () => {
      pushToast({ title: 'Estado actualizado', variant: 'success' })
      queryClient.invalidateQueries({ queryKey: ['platform-tenants'] })
    },
    onError: (error) => {
      pushToast({ title: 'No se pudo cambiar', description: error.message, variant: 'error' })
    },
  })

  const impersonateMutation = useMutation({
    mutationFn: async ({ tenantId, reason }: { tenantId: string; reason: string }) => {
      const { data, error } = await api.POST(
        '/api/v1/platform/tenants/{tenant_id}/impersonate',
        {
          headers: authHeaders,
          params: { path: { tenant_id: tenantId } },
          body: { reason },
        },
      )
      if (error) throw new Error(problemMessage(error))
      return data
    },
    onSuccess: (grant) => {
      if (!grant) return
      window.sessionStorage.setItem('nexo.impersonation_token', grant.token)
      setImpersonating(true)
      queryClient.invalidateQueries({ queryKey: ['tenant'] })
      pushToast({
        title: `Impersonando ${grant.tenant.name}`,
        description: 'Abre Gestión para ver el tenant como su usuario.',
        variant: 'success',
      })
      window.location.assign('/gestion')
    },
    onError: (error) => {
      pushToast({ title: 'No se pudo impersonar', description: error.message, variant: 'error' })
    },
  })

  const tenants = tenantsQuery.data?.items ?? []

  function clearImpersonation() {
    window.sessionStorage.removeItem('nexo.impersonation_token')
    setImpersonating(false)
    queryClient.invalidateQueries({ queryKey: ['tenant'] })
    pushToast({ title: 'Impersonación finalizada', variant: 'info' })
  }

  async function exportTenant(tenant: Tenant) {
    const response = await fetch(`/api/v1/platform/tenants/${tenant.id}/export`, {
      credentials: 'include',
      headers: authHeaders,
    })
    if (!response.ok) {
      pushToast({ title: 'No se pudo exportar', variant: 'error' })
      return
    }
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${tenant.slug}-export.zip`
    link.click()
    URL.revokeObjectURL(url)
  }

  async function deleteTenant(tenant: Tenant) {
    const value = window.prompt(`Escribe ${tenant.slug} para eliminar definitivamente:`)
    if (value !== tenant.slug) return
    const response = await fetch(
      `/api/v1/platform/tenants/${tenant.id}?confirm=${encodeURIComponent(value)}`,
      { method: 'DELETE', credentials: 'include', headers: authHeaders },
    )
    if (!response.ok) {
      pushToast({ title: 'No se pudo eliminar', variant: 'error' })
      return
    }
    await tenantsQuery.refetch()
    pushToast({ title: 'Tenant eliminado', variant: 'success' })
  }

  function impersonate(tenant: Tenant) {
    const reason = window.prompt(`Motivo para impersonar ${tenant.name}:`)
    if (!reason || reason.trim().length < 3) return
    impersonateMutation.mutate({ tenantId: tenant.id, reason: reason.trim() })
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">Consola de plataforma</p>
          <h2 className="font-display text-2xl font-bold text-white">Tenants</h2>
          <p className="mt-1 text-sm text-navy-300">
            Alta, estado, límites e impersonación auditada. La sesión de plataforma exige TOTP.
          </p>
        </div>
        {impersonating ? (
          <Button variant="secondary" onClick={clearImpersonation}>
            Salir de impersonación
          </Button>
        ) : null}
      </header>

      <section className="rounded-xl bg-white p-5 shadow-card">
        <div className="mb-4 flex items-center gap-2">
          <Plus className="h-4 w-4 text-plaza-600" aria-hidden />
          <h3 className="text-base font-bold text-navy-900">Nuevo tenant</h3>
        </div>
        <form
          className="grid gap-3 md:grid-cols-4"
          onSubmit={(event) => {
            event.preventDefault()
            createMutation.mutate({
              slug: slug.trim(),
              name: name.trim(),
              primary_domain: domain.trim() || undefined,
            })
          }}
        >
          <Input
            label="Slug"
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            placeholder="acme"
            required
          />
          <Input
            label="Nombre"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="ACME Gobierno"
            required
          />
          <Input
            label="Dominio primario"
            value={domain}
            onChange={(event) => setDomain(event.target.value)}
            placeholder="acme.localhost"
          />
          <div className="flex items-end">
            <Button type="submit" loading={createMutation.isPending} disabled={!hasAuth}>
              Crear tenant
            </Button>
          </div>
        </form>
      </section>

      <section className="rounded-xl bg-white p-5 shadow-card">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-navy-500" aria-hidden />
            <h3 className="text-base font-bold text-navy-900">Organizaciones</h3>
          </div>
          <span className="text-xs text-navy-400">
            {tenantsQuery.isFetching ? 'Actualizando…' : `${tenants.length} visibles`}
          </span>
        </div>

        {!hasAuth ? (
          <EmptyState
            title="Sesión requerida"
            description="Inicia sesión de plataforma para listar y administrar tenants."
            action={
              <Link to="/admin/login" className="text-sm font-semibold text-accent-700 underline">
                Iniciar sesión de plataforma
              </Link>
            }
          />
        ) : tenantsQuery.isLoading ? (
          <Spinner label="Cargando tenants" />
        ) : tenantsQuery.isError ? (
          <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">
            {tenantsQuery.error.message}
          </p>
        ) : tenants.length === 0 ? (
          <EmptyState title="Sin tenants" description="Crea el primero con el formulario superior." />
        ) : (
          <Table>
            <thead className="bg-navy-50 text-xs uppercase tracking-wide text-navy-500">
              <tr>
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Dominio</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Datasets</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {tenants.map((tenant) => (
                <tr key={tenant.id} className="align-middle">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-navy-900">{tenant.name}</p>
                    <p className="text-xs text-navy-400">{tenant.slug}</p>
                  </td>
                  <td className="px-4 py-3 text-sm text-navy-600">
                    {tenant.primary_domain ?? '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(tenant.status)}`}
                    >
                      {tenant.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-navy-600">
                    {tenant.limits.max_datasets}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void exportTenant(tenant)}
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden />
                        Exportar
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => impersonate(tenant)}
                        disabled={tenant.status !== 'active' || impersonateMutation.isPending}
                      >
                        <LogIn className="h-3.5 w-3.5" aria-hidden />
                        Impersonar
                      </Button>
                      {tenant.status === 'active' ? (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() =>
                            statusMutation.mutate({ tenantId: tenant.id, action: 'suspend' })
                          }
                        >
                          Suspender
                        </Button>
                      ) : null}
                      {tenant.status === 'suspended' ? (
                        <Button
                          size="sm"
                          onClick={() =>
                            statusMutation.mutate({ tenantId: tenant.id, action: 'activate' })
                          }
                        >
                          Activar
                        </Button>
                      ) : null}
                      {tenant.status !== 'archived' ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            statusMutation.mutate({ tenantId: tenant.id, action: 'archive' })
                          }
                        >
                          Archivar
                        </Button>
                      ) : (
                        <Button size="sm" variant="danger" onClick={() => void deleteTenant(tenant)}>
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                          Eliminar
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </section>

      <p className="flex items-center gap-2 text-xs text-navy-400">
        <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
        Toda creación, cambio de estado e impersonación queda en la auditoría.
      </p>
    </div>
  )
}
