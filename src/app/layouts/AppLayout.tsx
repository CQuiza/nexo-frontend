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

const items = [
  {
    to: '/gestion/catalogo',
    label: 'Catálogo',
    icon: Database,
    permission: 'dataset:read',
  },
  { to: '/gestion/mapa', label: 'Visor', icon: MapPinned, permission: 'dataset:read' },
  {
    to: '/gestion/indicadores',
    label: 'Indicadores',
    icon: BarChart3,
    permission: 'analytics:read',
  },
  { to: '/gestion/ingestion', label: 'Ingesta', icon: Upload, permission: 'dataset:read' },
  {
    to: '/gestion/gobernanza',
    label: 'Gobernanza',
    icon: ShieldCheck,
    permission: 'governance:read',
  },
  {
    to: '/gestion/ajustes/organizacion',
    label: 'Organización',
    icon: Building2,
    permission: 'tenant:read',
  },
  {
    to: '/gestion/ajustes/usuarios',
    label: 'Usuarios',
    icon: Users,
    permission: 'member:read',
  },
  {
    to: '/gestion/ajustes/api-keys',
    label: 'API keys',
    icon: KeyRound,
    permission: 'tenant:manage',
  },
  {
    to: '/gestion/ajustes/auditoria',
    label: 'Auditoría',
    icon: ScrollText,
    permission: 'audit:read',
  },
  {
    to: '/gestion/ajustes/dependencias',
    label: 'Dependencias',
    icon: Network,
    permission: 'dependency:read',
  },
  { to: '/gestion/ajustes/roles', label: 'Roles', icon: Users, permission: 'role:read' },
  {
    to: '/gestion/ajustes/conectores',
    label: 'Conectores',
    icon: Cable,
    permission: 'connector:read',
  },
]

export function AppLayout() {
  const { data: tenant } = useTenant()
  const auth = useAuth()
  const tenantName = tenant?.name ?? 'ACME'
  const tenantSlug = tenant?.slug ?? 'acme'
  const impersonatedBy = tenant?.impersonated_by

  return (
    <div className="flex min-h-screen bg-navy-50">
      <aside className="hidden w-64 flex-col border-r border-navy-100 bg-white p-4 lg:flex">
        <div className="mb-8 flex items-center gap-3 px-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy-900 text-sm font-bold text-white">
            NX
          </span>
          <div>
            <p className="text-sm font-bold text-navy-900">NEXO</p>
            <p className="text-[11px] uppercase tracking-widest text-navy-400">{tenantSlug}</p>
          </div>
        </div>
        <nav className="flex flex-col gap-1" aria-label="Navegación de gestión">
          {items
            .filter(({ permission }) => !permission || auth.hasPermission(permission))
            .map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium ${
                  isActive
                    ? 'bg-navy-900 text-white'
                    : 'text-navy-600 hover:bg-navy-50 hover:text-navy-900'
                }`
              }
            >
              <Icon className="h-4 w-4" aria-hidden />
              {label}
            </NavLink>
            ))}
        </nav>
        <div className="mt-auto rounded-lg bg-navy-50 p-3 text-xs text-navy-500">
          <p className="font-semibold text-navy-700">NEXO</p>
          <p className="mt-0.5">Datos territoriales gobernados</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-navy-100 bg-white px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-navy-400">Espacio de gestión</p>
            <h1 className="text-lg font-bold text-navy-900">{tenantName}</h1>
          </div>
          <div className="flex items-center gap-3">
            <NotificationBell />
            <span className="rounded-full bg-plaza-50 px-3 py-1 text-xs font-semibold text-plaza-700">
              {impersonatedBy ? `Impersonado por ${impersonatedBy}` : 'Tenant activo'}
            </span>
            <span className="hidden text-right sm:block">
              <span className="block text-xs font-semibold text-navy-700">
                {auth.user?.full_name ?? auth.user?.email}
              </span>
              <span className="block text-[11px] text-navy-400">{auth.user?.email}</span>
            </span>
            <button
              type="button"
              onClick={() => void auth.logout()}
              className="grid h-9 w-9 place-items-center rounded-full bg-navy-100 text-navy-700 hover:bg-navy-200"
              aria-label="Cerrar sesión"
            >
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </header>
        <main className="min-w-0 flex-1 p-5">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
