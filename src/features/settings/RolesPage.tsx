import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { KeyRound, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import {
  useCreateRole,
  usePermissions,
  useRoles,
  useUpdateRolePermissions,
  type Permission,
  type Role,
} from './api'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { Input } from '@/shared/ui/Input'
import { useToast } from '@/shared/ui/toast-context'

const RESOURCE_LABELS: Record<string, string> = {
  dependency: 'Organización',
  role: 'Roles',
  member: 'Miembros',
  dataset: 'Datasets',
  record: 'Registros',
  acl: 'ACL',
  audit: 'Auditoría',
  tenant: 'Tenant',
}

function groupByResource(permissions: Permission[]): [string, Permission[]][] {
  const groups = new Map<string, Permission[]>()
  for (const permission of permissions) {
    groups.set(permission.resource, [...(groups.get(permission.resource) ?? []), permission])
  }
  return [...groups.entries()]
}

export function RolesPage() {
  const auth = useAuth()
  const canManage = auth.hasPermission('role:manage')
  const roles = useRoles()
  const permissions = usePermissions()
  const createRole = useCreateRole()
  const updatePermissions = useUpdateRolePermissions()
  const { pushToast } = useToast()

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Set<string>>(new Set())
  const [key, setKey] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  const selected: Role | null = useMemo(() => {
    const items = roles.data ?? []
    return items.find((role) => role.id === selectedId) ?? items[0] ?? null
  }, [roles.data, selectedId])

  useEffect(() => {
    if (selected) {
      setDraft(new Set(selected.permissions))
      setSelectedId(selected.id)
    }
  }, [selected])

  const groups = useMemo(() => groupByResource(permissions.data ?? []), [permissions.data])
  const changed =
    selected !== null &&
    (draft.size !== selected.permissions.length ||
      selected.permissions.some((permission) => !draft.has(permission)))

  function toggle(permissionKey: string) {
    setDraft((current) => {
      const next = new Set(current)
      if (next.has(permissionKey)) next.delete(permissionKey)
      else next.add(permissionKey)
      return next
    })
  }

  async function savePermissions() {
    if (!selected) return
    try {
      await updatePermissions.mutateAsync({
        roleId: selected.id,
        permissions: [...draft].sort(),
      })
      pushToast({ title: 'Matriz actualizada', variant: 'success' })
    } catch (exc) {
      pushToast({
        title: 'No se pudo guardar',
        description: exc instanceof Error ? exc.message : undefined,
        variant: 'error',
      })
    }
  }

  async function submitCreate(event: FormEvent) {
    event.preventDefault()
    try {
      const created = await createRole.mutateAsync({
        key: key.trim().toLowerCase(),
        name: name.trim(),
        description: description.trim(),
        permissions: [],
      })
      pushToast({ title: 'Rol creado', variant: 'success' })
      setKey('')
      setName('')
      setDescription('')
      setSelectedId(created.id)
    } catch (exc) {
      pushToast({
        title: 'No se pudo crear el rol',
        description: exc instanceof Error ? exc.message : undefined,
        variant: 'error',
      })
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">Ajustes</p>
        <h2 className="font-display text-2xl font-bold text-ink-900">Roles y permisos</h2>
        <p className="mt-1 text-sm text-navy-500">
          Los roles de sistema son plantillas inmutables; puedes crear roles propios y ajustar su
          matriz.
        </p>
      </header>

      {canManage ? (
        <section className="rounded-xl bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-plaza-600" aria-hidden />
            <h3 className="text-base font-bold text-navy-900">Nuevo rol</h3>
          </div>
          <form className="grid gap-3 md:grid-cols-4" onSubmit={submitCreate}>
            <Input
              label="Clave"
              value={key}
              onChange={(event) => setKey(event.target.value)}
              placeholder="analista_sig"
              required
              minLength={3}
            />
            <Input
              label="Nombre"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Analista SIG"
              required
              minLength={2}
            />
            <Input
              label="Descripción"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Consulta y descarga"
            />
            <div className="flex items-end">
              <Button type="submit" className="w-full" loading={createRole.isPending}>
                Crear rol
              </Button>
            </div>
          </form>
        </section>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <section className="rounded-xl bg-white p-4 shadow-card">
          <h3 className="mb-3 text-sm font-bold text-navy-900">Roles</h3>
          {roles.isLoading ? <p className="text-sm text-navy-500">Cargando…</p> : null}
          {roles.error ? (
            <p className="text-sm text-red-700">
              {roles.error instanceof Error ? roles.error.message : 'Error al cargar.'}
            </p>
          ) : null}
          <ul className="space-y-1">
            {(roles.data ?? []).map((role) => (
              <li key={role.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(role.id)}
                  className={`w-full rounded-md px-3 py-2 text-left text-sm ${
                    selected?.id === role.id
                      ? 'bg-navy-900 text-white'
                      : 'text-navy-700 hover:bg-navy-50'
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{role.name}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] uppercase ${
                        role.is_system
                          ? 'bg-info/10 text-info'
                          : 'bg-plaza-100 text-plaza-800'
                      }`}
                    >
                      {role.is_system ? 'sistema' : 'custom'}
                    </span>
                  </span>
                  <span className="mt-0.5 block font-mono text-[11px] opacity-70">
                    {role.key} · {role.permissions.length} permisos
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl bg-white p-5 shadow-card">
          {selected ? (
            <>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="flex items-center gap-2 text-base font-bold text-navy-900">
                    <ShieldCheck className="h-4 w-4 text-plaza-600" aria-hidden />
                    {selected.name}
                  </h3>
                  <p className="mt-1 text-sm text-navy-500">
                    {selected.description || 'Sin descripción.'}
                  </p>
                </div>
                {canManage && !selected.is_system ? (
                  <Button
                    onClick={() => void savePermissions()}
                    disabled={!changed}
                    loading={updatePermissions.isPending}
                  >
                    Guardar cambios
                  </Button>
                ) : (
                  <span className="rounded-full bg-navy-100 px-3 py-1 text-xs font-semibold text-navy-500">
                    Solo lectura
                  </span>
                )}
              </div>
              {permissions.isLoading ? (
                <p className="text-sm text-navy-500">Cargando permisos…</p>
              ) : null}
              <div className="space-y-5">
                {groups.map(([resource, items]) => (
                  <div key={resource}>
                    <h4 className="mb-2 text-xs font-bold uppercase tracking-widest text-navy-400">
                      {RESOURCE_LABELS[resource] ?? resource}
                    </h4>
                    <div className="grid gap-2 md:grid-cols-2">
                      {items.map((permission) => (
                        <label
                          key={permission.key}
                          className="flex items-start gap-2 rounded-md border border-navy-100 p-2 text-sm"
                        >
                          <input
                            type="checkbox"
                            className="mt-0.5"
                            checked={draft.has(permission.key)}
                            onChange={() => toggle(permission.key)}
                            disabled={!canManage || selected.is_system}
                          />
                          <span>
                            <span className="block font-medium text-navy-800">
                              {permission.name}
                            </span>
                            <span className="block font-mono text-[11px] text-navy-400">
                              {permission.key}
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyState title="Sin roles" description="Crea un rol para definir su matriz." />
          )}
        </section>
      </div>
    </div>
  )
}
