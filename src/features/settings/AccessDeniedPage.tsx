import { Link, useLocation } from 'react-router-dom'
import { ShieldOff } from 'lucide-react'

const LABELS: Record<string, string> = {
  'dependency:read': 'ver dependencias',
  'dependency:manage': 'administrar dependencias',
  'role:read': 'ver roles',
  'role:manage': 'administrar roles',
  'member:read': 'ver miembros',
  'member:manage': 'administrar miembros',
  'acl:read': 'ver ACL',
  'acl:manage': 'administrar ACL',
}

export function AccessDeniedPage() {
  const location = useLocation()
  const state = (location.state as { from?: string; permission?: string } | null) ?? {}
  const permission = state.permission

  return (
    <div className="mx-auto max-w-lg rounded-xl bg-white p-8 text-center shadow-card">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-red-50 text-red-600">
        <ShieldOff className="h-6 w-6" aria-hidden />
      </span>
      <h2 className="mt-4 text-xl font-bold text-navy-900">Acceso denegado</h2>
      <p className="mt-2 text-sm text-navy-500">
        Tu cuenta no tiene permiso para{' '}
        {permission ? (LABELS[permission] ?? permission) : 'esta sección'}.
        {state.from ? ' La ruta solicitada no se abrió.' : ''}
      </p>
      <p className="mt-3 rounded-md bg-navy-50 p-3 text-xs text-navy-500">
        Pide a un administrador de la organización que revise tus roles o el ámbito de tu
        dependencia.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link
          to="/gestion/catalogo"
          className="rounded-md bg-plaza-600 px-4 py-2 text-sm font-semibold text-white hover:bg-plaza-700"
        >
          Volver al catálogo
        </Link>
        <Link
          to="/"
          className="rounded-md border border-navy-200 px-4 py-2 text-sm font-semibold text-navy-700 hover:bg-navy-50"
        >
          Portal público
        </Link>
      </div>
    </div>
  )
}
