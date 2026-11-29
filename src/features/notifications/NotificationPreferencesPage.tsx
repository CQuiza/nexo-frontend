import { useEffect, useState } from 'react'
import {
  useNotificationPreferences,
  useUpdateNotificationPreferences,
  type NotificationPreference,
} from './api'
import { Button } from '@/shared/ui/Button'
import { useToast } from '@/shared/ui/toast-context'

const LABELS: Record<string, string> = {
  'security.password_changed': 'Cambios de contraseña',
  'security.mfa_changed': 'Cambios de segundo factor',
  'governance.submitted': 'Changesets enviados a revisión',
  'governance.approved': 'Changesets aprobados',
  'governance.rejected': 'Changesets rechazados',
  'governance.published': 'Datasets publicados',
  'connector.failed': 'Fallos de conectores',
  'export.ready': 'Exportaciones listas',
  'role.changed': 'Cambios de rol o ACL',
}

export function NotificationPreferencesPage() {
  const query = useNotificationPreferences()
  const update = useUpdateNotificationPreferences()
  const { pushToast } = useToast()
  const [items, setItems] = useState<NotificationPreference[]>([])

  useEffect(() => {
    if (query.data) setItems(query.data)
  }, [query.data])

  function toggle(type: string, channel: 'in_app' | 'email') {
    setItems((current) =>
      current.map((item) =>
        item.type === type ? { ...item, [channel]: !item[channel] } : item,
      ),
    )
  }

  async function save() {
    await update.mutateAsync(
      items.map(({ type, in_app, email }) => ({ type, in_app, email })),
    )
    pushToast({ title: 'Preferencias guardadas', variant: 'success' })
  }

  return (
    <div className="max-w-3xl space-y-5">
      <header>
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">Ajustes</p>
        <h2 className="font-display text-2xl font-bold text-ink-900">Preferencias de notificación</h2>
        <p className="mt-1 text-sm text-navy-500">
          Elige qué avisos recibes en la campana y por correo. Los avisos críticos de seguridad no
          se pueden desactivar.
        </p>
      </header>

      {query.isLoading ? <p className="text-sm text-navy-500">Cargando…</p> : null}
      <div className="overflow-hidden rounded-xl bg-white shadow-card">
        <div className="grid grid-cols-[1fr_90px_90px] border-b border-navy-100 px-5 py-3 text-[11px] uppercase tracking-wide text-navy-400">
          <span>Tipo</span>
          <span className="text-center">Campana</span>
          <span className="text-center">Correo</span>
        </div>
        {items.map((item) => (
          <div
            key={item.type}
            className="grid grid-cols-[1fr_90px_90px] items-center border-b border-navy-50 px-5 py-3 text-sm"
          >
            <div>
              <p className="font-medium text-navy-800">{LABELS[item.type] ?? item.type}</p>
              {item.critical ? (
                <p className="text-[11px] text-amber-700">Crítico: siempre activo</p>
              ) : null}
            </div>
            <label className="flex justify-center">
              <input
                type="checkbox"
                checked={item.in_app}
                disabled={item.critical}
                onChange={() => toggle(item.type, 'in_app')}
                aria-label={`Campana para ${LABELS[item.type] ?? item.type}`}
              />
            </label>
            <label className="flex justify-center">
              <input
                type="checkbox"
                checked={item.email}
                disabled={item.critical}
                onChange={() => toggle(item.type, 'email')}
                aria-label={`Correo para ${LABELS[item.type] ?? item.type}`}
              />
            </label>
          </div>
        ))}
      </div>
      <Button loading={update.isPending} onClick={() => void save()}>
        Guardar preferencias
      </Button>
    </div>
  )
}
