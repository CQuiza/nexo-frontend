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
    <div className="mx-auto max-w-lg border border-line bg-surface p-8 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center bg-danger/10 text-danger">
        <ShieldOff className="h-6 w-6" aria-hidden />
      </span>
      <h2 className="mt-4 font-display text-2xl font-bold text-ink-900">Acceso denegado</h2>
      <p className="mt-2 text-[13px] leading-relaxed text-ink-500">
        Tu cuenta no tiene permiso para{' '}
        {permission ? (LABELS[permission] ?? permission) : 'esta sección'}.
        {state.from ? ' La ruta solicitada no se abrió.' : ''}
      </p>
      <p className="mt-3 border border-line bg-ink-50 p-3 text-[11.5px] leading-relaxed text-ink-500">
        Pide a un administrador de la organización que revise tus roles o el ámbito de tu
        dependencia.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link
          to="/gestion/catalogo"
          className="inline-flex h-10 items-center border border-ink-900 bg-ink-900 px-4 text-[10.5px] font-bold uppercase tracking-[0.08em] text-canvas transition-colors hover:bg-ink-950"
        >
          Volver al catálogo
        </Link>
        <Link
          to="/"
          className="inline-flex h-10 items-center border border-ink-900/40 px-4 text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-900 transition-colors hover:border-ink-900"
        >
          Portal público
        </Link>
      </div>
    </div>
  )
}
