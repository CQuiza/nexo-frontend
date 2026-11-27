import { Building2, Globe2, LogOut, ScrollText, ShieldCheck } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { usePlatformAuth } from '@/features/auth/auth-context'

const items = [
  { to: '/admin/tenants', label: 'Tenants', icon: Globe2 },
  { to: '/admin/organizacion', label: 'Organización', icon: Building2 },
  { to: '/admin/permisos', label: 'Permisos', icon: ShieldCheck },
  { to: '/admin/auditoria', label: 'Auditoría', icon: ScrollText },
]

export function AdminLayout() {
  const auth = usePlatformAuth()

  return (
    <div className="flex min-h-screen bg-navy-950 text-white">
      <aside className="hidden w-64 flex-col border-r border-white/10 bg-navy-950 p-4 lg:flex">
        <div className="mb-8 flex items-center gap-3 px-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-white text-sm font-bold text-navy-900">
            NX
          </span>
          <div>
            <p className="text-sm font-bold">Consola NEXO</p>
            <p className="text-[11px] uppercase tracking-widest text-navy-300">Plataforma</p>
          </div>
        </div>
        <nav className="flex flex-col gap-1" aria-label="Navegación de administración">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium ${
                  isActive
                    ? 'bg-white text-navy-950'
                    : 'text-navy-200 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto rounded-lg bg-white/5 p-3 text-xs text-navy-300">
          Consola de tenant y plataforma
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-navy-300">Administración</p>
            <h1 className="text-lg font-bold">Consola de plataforma</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-right sm:block">
              <span className="block text-xs font-semibold text-white">
                {auth.user?.full_name ?? auth.user?.email}
              </span>
              <span className="block text-[11px] text-navy-300">{auth.user?.email}</span>
            </span>
            <button
              type="button"
              onClick={() => void auth.logout()}
              className="grid h-9 w-9 place-items-center rounded-full border border-white/20 text-navy-100 hover:bg-white/10"
              aria-label="Cerrar sesión de plataforma"
            >
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </header>
        <main className="min-w-0 flex-1 p-5 text-white">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
