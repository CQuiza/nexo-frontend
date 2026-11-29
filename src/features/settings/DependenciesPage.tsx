import { useMemo, useState, type FormEvent } from 'react'
import { Network, Plus, Trash2 } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import {
  useCreateDependency,
  useDeleteDependency,
  useDependencies,
  useUpdateDependency,
  type Dependency,
} from './api'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { Input } from '@/shared/ui/Input'
import { useToast } from '@/shared/ui/toast-context'

interface TreeRow {
  dependency: Dependency
  depth: number
}

function orderTree(items: Dependency[]): TreeRow[] {
  const byParent = new Map<string | null, Dependency[]>()
  for (const item of items) {
    const key = item.parent_id ?? null
    byParent.set(key, [...(byParent.get(key) ?? []), item])
  }
  const rows: TreeRow[] = []
  const visit = (parent: string | null, depth: number, seen: Set<string>) => {
    for (const item of byParent.get(parent) ?? []) {
      if (seen.has(item.id)) continue
      seen.add(item.id)
      rows.push({ dependency: item, depth })
      visit(item.id, depth + 1, seen)
    }
  }
  visit(null, 0, new Set())
  for (const item of items) {
    if (!rows.some((row) => row.dependency.id === item.id)) {
      rows.push({ dependency: item, depth: 0 })
    }
  }
  return rows
}

const selectClass =
  'h-10 rounded-md border border-navy-200 bg-white px-3 text-sm text-navy-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-100'

export function DependenciesPage() {
  const auth = useAuth()
  const canManage = auth.hasPermission('dependency:manage')
  const { data: dependencies = [], isLoading, error } = useDependencies()
  const create = useCreateDependency()
  const update = useUpdateDependency()
  const remove = useDeleteDependency()
  const { pushToast } = useToast()

  const [slug, setSlug] = useState('')
  const [name, setName] = useState('')
  const [parentId, setParentId] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftName, setDraftName] = useState('')
  const [draftParent, setDraftParent] = useState('')
  const [draftActive, setDraftActive] = useState(true)

  const rows = useMemo(() => orderTree(dependencies), [dependencies])

  async function submitCreate(event: FormEvent) {
    event.preventDefault()
    try {
      await create.mutateAsync({
        slug: slug.trim().toLowerCase(),
        name: name.trim(),
        parent_id: parentId || null,
      })
      pushToast({ title: 'Dependencia creada', variant: 'success' })
      setSlug('')
      setName('')
      setParentId('')
    } catch (exc) {
      pushToast({
        title: 'No se pudo crear',
        description: exc instanceof Error ? exc.message : undefined,
        variant: 'error',
      })
    }
  }

  function startEdit(dependency: Dependency) {
    setEditingId(dependency.id)
    setDraftName(dependency.name)
    setDraftParent(dependency.parent_id ?? '')
    setDraftActive(dependency.active)
  }

  async function saveEdit(event: FormEvent) {
    event.preventDefault()
    if (!editingId) return
    try {
      await update.mutateAsync({
        id: editingId,
        name: draftName.trim(),
        parent_id: draftParent || null,
        active: draftActive,
      })
      pushToast({ title: 'Dependencia actualizada', variant: 'success' })
      setEditingId(null)
    } catch (exc) {
      pushToast({
        title: 'No se pudo actualizar',
        description: exc instanceof Error ? exc.message : undefined,
        variant: 'error',
      })
    }
  }

  async function handleDelete(dependency: Dependency) {
    if (!window.confirm(`¿Eliminar la dependencia ${dependency.name}?`)) return
    try {
      await remove.mutateAsync(dependency.id)
      pushToast({ title: 'Dependencia eliminada', variant: 'success' })
    } catch (exc) {
      pushToast({
        title: 'No se pudo eliminar',
        description: exc instanceof Error ? exc.message : undefined,
        variant: 'error',
      })
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">Ajustes</p>
        <h2 className="font-display text-2xl font-bold text-ink-900">Dependencias</h2>
        <p className="mt-1 text-sm text-navy-500">
          Árbol organizacional que delimita el ámbito de roles y permisos.
        </p>
      </header>

      {canManage ? (
        <section className="rounded-xl bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center gap-2">
            <Plus className="h-4 w-4 text-plaza-600" aria-hidden />
            <h3 className="text-base font-bold text-navy-900">Nueva dependencia</h3>
          </div>
          <form className="grid gap-3 md:grid-cols-4" onSubmit={submitCreate}>
            <Input
              label="Slug"
              value={slug}
              onChange={(event) => setSlug(event.target.value)}
              placeholder="direccion-datos"
              required
              minLength={3}
            />
            <Input
              label="Nombre"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Dirección de Datos"
              required
              minLength={2}
            />
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-navy-700">Dependencia padre</span>
              <select
                className={selectClass}
                value={parentId}
                onChange={(event) => setParentId(event.target.value)}
              >
                <option value="">Raíz</option>
                {dependencies
                  .filter((item) => !item.is_root)
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
              </select>
            </label>
            <div className="flex items-end">
              <Button type="submit" className="w-full" loading={create.isPending}>
                Crear
              </Button>
            </div>
          </form>
        </section>
      ) : null}

      <section className="rounded-xl bg-white p-5 shadow-card">
        <div className="mb-4 flex items-center gap-2">
          <Network className="h-4 w-4 text-plaza-600" aria-hidden />
          <h3 className="text-base font-bold text-navy-900">Árbol</h3>
        </div>
        {isLoading ? <p className="text-sm text-navy-500">Cargando dependencias…</p> : null}
        {error ? (
          <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">
            {error instanceof Error ? error.message : 'No se pudieron cargar.'}
          </p>
        ) : null}
        {!isLoading && rows.length === 0 ? (
          <EmptyState title="Sin dependencias" description="Crea la primera dependencia." />
        ) : null}
        {rows.length > 0 ? (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-navy-100 text-xs uppercase tracking-wide text-navy-400">
              <tr>
                <th className="py-2">Dependencia</th>
                <th className="py-2">Slug</th>
                <th className="py-2">Miembros</th>
                <th className="py-2">Estado</th>
                {canManage ? <th className="py-2 text-right">Acciones</th> : null}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ dependency, depth }) => (
                <tr key={dependency.id} className="border-b border-navy-50 last:border-0">
                  <td className="py-2">
                    {editingId === dependency.id ? (
                      <form className="flex flex-wrap items-center gap-2" onSubmit={saveEdit}>
                        <Input
                          aria-label="Nombre de la dependencia"
                          value={draftName}
                          onChange={(event) => setDraftName(event.target.value)}
                          required
                          minLength={2}
                        />
                        <select
                          aria-label="Dependencia padre"
                          className={selectClass}
                          value={draftParent}
                          onChange={(event) => setDraftParent(event.target.value)}
                          disabled={dependency.is_root}
                        >
                          <option value="">Raíz</option>
                          {dependencies
                            .filter(
                              (item) =>
                                !item.is_root && item.id !== dependency.id,
                            )
                            .map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name}
                              </option>
                            ))}
                        </select>
                        <label className="flex items-center gap-1 text-xs text-navy-600">
                          <input
                            type="checkbox"
                            checked={draftActive}
                            onChange={(event) => setDraftActive(event.target.checked)}
                            disabled={dependency.is_root}
                          />
                          Activa
                        </label>
                        <Button type="submit" size="sm" loading={update.isPending}>
                          Guardar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditingId(null)}
                        >
                          Cancelar
                        </Button>
                      </form>
                    ) : (
                      <span
                        className="font-medium text-navy-800"
                        style={{ paddingLeft: `${depth * 16}px` }}
                      >
                        {depth > 0 ? '└ ' : ''}
                        {dependency.name}
                        {dependency.is_root ? (
                          <span className="ml-2 rounded bg-navy-100 px-1.5 py-0.5 text-[10px] uppercase text-navy-500">
                            raíz
                          </span>
                        ) : null}
                      </span>
                    )}
                  </td>
                  <td className="py-2 font-mono text-xs text-navy-500">{dependency.slug}</td>
                  <td className="py-2 text-navy-600">{dependency.member_count}</td>
                  <td className="py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        dependency.active
                          ? 'bg-success/10 text-success'
                          : 'bg-navy-100 text-navy-500'
                      }`}
                    >
                      {dependency.active ? 'Activa' : 'Inactiva'}
                    </span>
                  </td>
                  {canManage ? (
                    <td className="py-2 text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => startEdit(dependency)}
                          disabled={dependency.is_root}
                        >
                          Editar
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleDelete(dependency)}
                          disabled={dependency.is_root || remove.isPending}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                          Eliminar
                        </Button>
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </section>
    </div>
  )
}
