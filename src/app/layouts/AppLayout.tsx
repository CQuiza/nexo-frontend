import {
  BarChart3,
  Building2,
  Cable,
  Database,
  LogOut,
  MapPinned,
  Network,
  ShieldCheck,
  KeyRound,
  ScrollText,
  Upload,
  Users,
} from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { useTenant } from '@/features/tenant/useTenant'
import { useAuth } from '@/features/auth/auth-context'
import { NotificationBell } from '@/features/notifications/NotificationBell'
import { BrandMark } from '@/shared/ui/BrandMark'
import { Badge } from '@/shared/ui/Badge'
import { useDocumentTitle } from '@/shared/seo/useDocumentTitle'

type Item = {
  to: string
  label: string
  icon: typeof Database
  permission: string
}

const groups: { label: string; items: Item[] }[] = [
  {
    label: 'Datos',
    items: [
      { to: '/gestion/catalogo', label: 'Catálogo', icon: Database, permission: 'dataset:read' },
      { to: '/gestion/mapa', label: 'Visor', icon: MapPinned, permission: 'dataset:read' },
      { to: '/gestion/indicadores', label: 'Indicadores', icon: BarChart3, permission: 'analytics:read' },
      { to: '/gestion/ingestion', label: 'Ingesta', icon: Upload, permission: 'dataset:read' },
      { to: '/gestion/gobernanza', label: 'Gobernanza', icon: ShieldCheck, permission: 'governance:read' },
    ],
  },
  {
    label: 'Organización',
    items: [
      { to: '/gestion/ajustes/organizacion', label: 'Organización', icon: Building2, permission: 'tenant:read' },
      { to: '/gestion/ajustes/usuarios', label: 'Usuarios', icon: Users, permission: 'member:read' },
      { to: '/gestion/ajustes/roles', label: 'Roles', icon: Users, permission: 'role:read' },
      { to: '/gestion/ajustes/dependencias', label: 'Dependencias', icon: Network, permission: 'dependency:read' },
      { to: '/gestion/ajustes/conectores', label: 'Conectores', icon: Cable, permission: 'connector:read' },
    ],
  },
  {
    label: 'Control',
    items: [
      { to: '/gestion/ajustes/api-keys', label: 'API keys', icon: KeyRound, permission: 'tenant:manage' },
      { to: '/gestion/ajustes/auditoria', label: 'Auditoría', icon: ScrollText, permission: 'audit:read' },
    ],
  },
]

const allItems = groups.flatMap((group) => group.items)

export function AppLayout() {
  const { data: tenant } = useTenant()
  const auth = useAuth()
  const tenantName = tenant?.name ?? 'ACME'
  const tenantSlug = tenant?.slug ?? 'acme'
  const impersonatedBy = tenant?.impersonated_by
  useDocumentTitle(`${tenantSlug} · Gestión`)
  const initials = (auth.user?.full_name ?? auth.user?.email ?? 'NX')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const can = (permission: string) => !permission || auth.hasPermission(permission)

  return (
    <div className="flex min-h-screen bg-canvas-app text-ink-900">
      <aside className="hidden border-r border-line bg-surface lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-[236px] lg:flex-col">
        <div className="flex items-center gap-3 border-b border-line px-5 py-5">
          <span className="grid h-9 w-9 shrink-0 place-items-center bg-ink-900 text-sand">
            <BrandMark size={18} />
          </span>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold leading-none tracking-[0.12em] text-ink-900">
              NEXO
            </p>
            <p className="mt-1 truncate text-[9.5px] font-bold uppercase tracking-[0.15em] text-ink-500">
              {tenantSlug}
            </p>
          </div>
        </div>

        <nav className="no-scrollbar flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-5" aria-label="Navegación de gestión">
          {groups.map((group) => {
            const items = group.items.filter(({ permission }) => can(permission))
            if (items.length === 0) return null
            return (
              <div key={group.label}>
                <p className="px-3 text-[9.5px] font-bold uppercase tracking-[0.16em] text-ink-400">
                  {group.label}
                </p>
                <div className="mt-2 flex flex-col">
                  {items.map(({ to, label, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 border-l-2 px-3 py-2 text-[12.5px] font-semibold transition-colors ${
                          isActive
                            ? 'border-ink-900 bg-sand text-ink-900'
                            : 'border-transparent text-ink-600 hover:bg-ink-50 hover:text-ink-900'
                        }`
                      }
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                      {label}
                    </NavLink>
                  ))}
                </div>
              </div>
            )
          })}
        </nav>

        <div className="border-t border-line px-4 py-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink-900 text-[10px] font-bold text-canvas">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-semibold text-ink-800">
                {auth.user?.full_name ?? auth.user?.email}
              </p>
              <p className="truncate text-[10.5px] text-ink-400">{auth.user?.email}</p>
            </div>
            <button
              type="button"
              onClick={() => void auth.logout()}
              className="grid h-8 w-8 shrink-0 place-items-center border border-line text-ink-600 transition-colors hover:border-ink-900 hover:text-ink-900"
              aria-label="Cerrar sesión"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-[236px]">
        <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-5 py-3.5 lg:px-6">
            <div className="min-w-0">
              <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-ink-400">
                Espacio de gestión
              </p>
              <h1 className="truncate text-base font-bold text-ink-900">{tenantName}</h1>
            </div>
            <div className="flex items-center gap-2.5">
              <NotificationBell />
              {impersonatedBy ? (
                <Badge tone="warning">Impersonado por {impersonatedBy}</Badge>
              ) : (
                <Badge tone="sand" className="hidden sm:inline-flex">
                  Tenant activo
                </Badge>
              )}
              <span className="hidden text-right lg:block xl:hidden">
                <span className="block text-[11px] font-semibold text-ink-700">
                  {auth.user?.full_name ?? auth.user?.email}
                </span>
                <span className="block text-[10px] text-ink-400">{auth.user?.email}</span>
              </span>
              <button
                type="button"
                onClick={() => void auth.logout()}
                className="grid h-9 w-9 place-items-center border border-line text-ink-600 transition-colors hover:border-ink-900 hover:text-ink-900 lg:hidden"
                aria-label="Salir de la cuenta en móvil"
              >
                <LogOut className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>

          <nav
            className="no-scrollbar flex gap-1 overflow-x-auto border-t border-line px-3 py-2 lg:hidden"
            aria-label="Navegación de gestión móvil"
          >
            {allItems
              .filter(({ permission }) => can(permission))
              .map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `whitespace-nowrap px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.08em] ${
                      isActive ? 'bg-sand text-ink-900' : 'text-ink-500'
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
          </nav>
        </header>

        <main className="min-w-0 flex-1 p-5 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
