import { useEffect } from 'react'
import { BookOpen, Database, LayoutDashboard, MapPinned } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { usePublicPortal } from '@/features/public/api'
import { useAuth, usePlatformAuth } from '@/features/auth/auth-context'

const links = [
  { to: '/catalogo', label: 'Catálogo', icon: Database },
  { to: '/mapa', label: 'Visor', icon: MapPinned },
  { to: '/tableros', label: 'Tableros', icon: LayoutDashboard },
  { to: '/api', label: 'API', icon: BookOpen },
]

export function PublicLayout() {
  const portal = usePublicPortal()
  const tenantAuth = useAuth()
  const platformAuth = usePlatformAuth()
  const branding = portal.data?.tenant.branding
  const name = branding?.name ?? 'NEXO'
  const primary = branding?.primary_color ?? '#0b1f3a'
  const accent = branding?.accent_color ?? '#1f8a70'
  const logo = branding?.logo_url
  const accessLinks = [
    ...(tenantAuth.isAuthenticated
      ? [{ to: '/gestion/catalogo', label: 'Gestión' }]
      : []),
    ...(platformAuth.isAuthenticated
      ? [{ to: '/admin/tenants', label: 'Consola' }]
      : []),
  ]
  if (accessLinks.length === 0) accessLinks.push({ to: '/login', label: 'Ingresar' })

  useEffect(() => {
    if (!branding?.favicon_url) return
    let icon = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!icon) {
      icon = document.createElement('link')
      icon.rel = 'icon'
      document.head.appendChild(icon)
    }
    icon.href = branding.favicon_url
  }, [branding?.favicon_url])

  return (
    <div
      className="flex min-h-screen flex-col bg-navy-50"
      style={
        {
          '--tenant-primary': primary,
          '--tenant-accent': accent,
        } as React.CSSProperties
      }
    >
      <header className="border-b border-navy-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <Link to="/" className="flex items-center gap-3">
            {logo ? (
              <img src={logo} alt={name} className="h-9 w-9 rounded-lg object-contain" />
            ) : (
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-[var(--tenant-primary)] text-sm font-bold text-white">
                {name.slice(0, 2).toUpperCase()}
              </span>
            )}
            <span>
              <span className="block text-sm font-bold tracking-wide text-navy-900">{name}</span>
              <span className="block text-[11px] uppercase tracking-widest text-navy-400">
                Datos abiertos
              </span>
            </span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Navegación pública">
            {links.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium ${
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
          <div className="flex items-center gap-2">
            {accessLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="rounded-md border border-navy-200 px-3 py-2 text-sm font-semibold text-navy-700 hover:bg-navy-50"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-navy-100 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-xs text-navy-400 sm:flex-row sm:items-center sm:justify-between">
          <span>
            {name} · Portal de datos abiertos construido con NEXO
          </span>
          <div className="flex flex-wrap gap-4">
            <Link to="/legal" className="hover:text-navy-700">
              Privacidad y términos
            </Link>
            <Link to="/desarrolladores" className="hover:text-navy-700">
              Documentación API
            </Link>
            <a href="/redoc" className="hover:text-navy-700">
              OpenAPI
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
