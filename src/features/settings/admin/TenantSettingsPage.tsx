import { useEffect, useState } from 'react'
import { Building2, Palette, Save } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { useTenantSettings, useTenantUsage, useUpdateTenantSettings } from './api'
import { Button } from '@/shared/ui/Button'
import { useToast } from '@/shared/ui/toast-context'

const FIELD =
  'h-10 w-full rounded-md border border-navy-200 px-3 text-sm text-navy-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-100'

export function TenantSettingsPage() {
  const auth = useAuth()
  const canManage = auth.hasPermission('tenant:manage')
  const settings = useTenantSettings()
  const usage = useTenantUsage()
  const update = useUpdateTenantSettings()
  const { pushToast } = useToast()
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [domain, setDomain] = useState('')
  const [timezone, setTimezone] = useState('America/Bogota')
  const [license, setLicense] = useState('')
  const [privacy, setPrivacy] = useState('')
  const [terms, setTerms] = useState('')
  const [contact, setContact] = useState('')
  const [brandName, setBrandName] = useState('')
  const [logo, setLogo] = useState('')
  const [favicon, setFavicon] = useState('')
  const [primary, setPrimary] = useState('#0b1f3a')
  const [accent, setAccent] = useState('#1f8a70')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!settings.data) return
    const data = settings.data
    setName(data.name)
    setSlug(data.slug)
    setDomain(data.primary_domain ?? '')
    setTimezone(data.settings.timezone ?? 'America/Bogota')
    setLicense(data.settings.default_license ?? '')
    setPrivacy(data.settings.legal?.privacy ?? '')
    setTerms(data.settings.legal?.terms ?? '')
    setContact(data.settings.legal?.contact ?? '')
    setBrandName(data.branding.name)
    setLogo(data.branding.logo_url ?? '')
    setFavicon(data.branding.favicon_url ?? '')
    setPrimary(data.branding.primary_color)
    setAccent(data.branding.accent_color)
  }, [settings.data])

  async function save() {
    setError(null)
    try {
      await update.mutateAsync({
        name,
        slug,
        primary_domain: domain || null,
        timezone,
        default_license: license,
        legal: { privacy, terms, contact },
        branding: {
          name: brandName,
          logo_url: logo || null,
          favicon_url: favicon || null,
          primary_color: primary,
          accent_color: accent,
        },
      })
      pushToast({ title: 'Configuración guardada', variant: 'success' })
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'No se pudo guardar.')
    }
  }

  if (settings.isLoading) return <p className="text-sm text-navy-500">Cargando configuración…</p>
  if (settings.error) {
    return <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">No se pudo cargar la configuración.</p>
  }

  const limits = usage.data?.limits ?? {}
  const counts = usage.data?.usage ?? {}

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-navy-400">Ajustes</p>
          <h2 className="flex items-center gap-2 text-2xl font-bold text-navy-900">
            <Building2 className="h-5 w-5 text-plaza-600" aria-hidden />
            Organización y branding
          </h2>
          <p className="mt-1 text-sm text-navy-500">
            Identidad del tenant, dominio, textos legales y apariencia del portal.
          </p>
        </div>
        {canManage ? (
          <Button loading={update.isPending} onClick={() => void save()}>
            <Save className="h-4 w-4" aria-hidden />
            Guardar
          </Button>
        ) : null}
      </header>
      {error ? <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ['Datasets', counts.datasets ?? 0, limits.max_datasets],
          ['Registros', counts.records ?? 0, limits.max_records],
          ['Storage', `${Math.round((counts.storage_bytes ?? 0) / 1024 / 1024)} MB`, `${Math.round((limits.max_storage_bytes ?? 0) / 1024 / 1024)} MB`],
          ['Usuarios', counts.users ?? 0, limits.max_users],
          ['API rpm', counts.api_rpm ?? 0, limits.max_api_rpm],
        ].map(([label, value, max]) => (
          <div key={String(label)} className="rounded-xl bg-white p-4 shadow-card">
            <p className="text-[11px] uppercase tracking-wide text-navy-400">{String(label)}</p>
            <p className="mt-1 text-xl font-bold text-navy-900">{String(value)}</p>
            <p className="text-[11px] text-navy-400">límite {String(max ?? '—')}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <section className="rounded-xl bg-white p-5 shadow-card">
            <h3 className="text-base font-bold text-navy-900">Datos del tenant</h3>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <label className="text-sm text-navy-700">Nombre<input className={FIELD} value={name} readOnly={!canManage} onChange={(e) => setName(e.target.value)} /></label>
              <label className="text-sm text-navy-700">Slug<input className={FIELD} value={slug} readOnly={!canManage} onChange={(e) => setSlug(e.target.value)} /></label>
              <label className="text-sm text-navy-700">Dominio principal<input className={FIELD} value={domain} readOnly={!canManage} onChange={(e) => setDomain(e.target.value)} /></label>
              <label className="text-sm text-navy-700">Zona horaria<input className={FIELD} value={timezone} readOnly={!canManage} onChange={(e) => setTimezone(e.target.value)} /></label>
              <label className="text-sm text-navy-700">Licencia por defecto<input className={FIELD} value={license} readOnly={!canManage} onChange={(e) => setLicense(e.target.value)} /></label>
              <label className="text-sm text-navy-700">Contacto legal<input className={FIELD} value={contact} readOnly={!canManage} onChange={(e) => setContact(e.target.value)} /></label>
            </div>
          </section>

          <section className="rounded-xl bg-white p-5 shadow-card">
            <h3 className="flex items-center gap-2 text-base font-bold text-navy-900">
              <Palette className="h-4 w-4 text-plaza-600" aria-hidden />
              Branding
            </h3>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <label className="text-sm text-navy-700">Nombre público<input className={FIELD} value={brandName} readOnly={!canManage} onChange={(e) => setBrandName(e.target.value)} /></label>
              <label className="text-sm text-navy-700">Logo URL<input className={FIELD} value={logo} readOnly={!canManage} onChange={(e) => setLogo(e.target.value)} placeholder="https://…" /></label>
              <label className="text-sm text-navy-700">Favicon URL<input className={FIELD} value={favicon} readOnly={!canManage} onChange={(e) => setFavicon(e.target.value)} placeholder="https://…" /></label>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm text-navy-700">Primario<input type="color" className="mt-1 h-10 w-full rounded border border-navy-200" value={primary} disabled={!canManage} onChange={(e) => setPrimary(e.target.value)} /></label>
                <label className="text-sm text-navy-700">Acento<input type="color" className="mt-1 h-10 w-full rounded border border-navy-200" value={accent} disabled={!canManage} onChange={(e) => setAccent(e.target.value)} /></label>
              </div>
            </div>
          </section>

          <section className="rounded-xl bg-white p-5 shadow-card">
            <h3 className="text-base font-bold text-navy-900">Textos legales</h3>
            <label className="mt-3 block text-sm text-navy-700">Privacidad<textarea className="mt-1 w-full rounded-md border border-navy-200 p-2 text-sm" rows={4} value={privacy} readOnly={!canManage} onChange={(e) => setPrivacy(e.target.value)} /></label>
            <label className="mt-3 block text-sm text-navy-700">Términos<textarea className="mt-1 w-full rounded-md border border-navy-200 p-2 text-sm" rows={4} value={terms} readOnly={!canManage} onChange={(e) => setTerms(e.target.value)} /></label>
          </section>
        </div>

        <aside className="h-fit rounded-xl bg-white p-5 shadow-card">
          <p className="text-xs uppercase tracking-widest text-navy-400">Vista previa</p>
          <div className="mt-3 overflow-hidden rounded-lg border border-navy-100">
            <div className="p-5 text-white" style={{ backgroundColor: primary }}>
              <div className="flex items-center gap-2">
                {logo ? <img src={logo} alt="" className="h-8 w-8 rounded object-contain" /> : <span className="grid h-8 w-8 place-items-center rounded bg-white/20 text-xs font-bold">{brandName.slice(0, 2).toUpperCase()}</span>}
                <div><p className="text-sm font-bold">{brandName || name}</p><p className="text-[10px] opacity-80">Datos abiertos</p></div>
              </div>
              <p className="mt-6 text-xl font-bold">Datos para decidir mejor.</p>
              <div className="mt-3 h-8 w-28 rounded" style={{ backgroundColor: accent }} />
            </div>
            <div className="p-4 text-xs text-navy-500">
              <p className="font-semibold text-navy-800">{name}</p>
              <p className="mt-1">{license || 'Licencia de datos'}</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
