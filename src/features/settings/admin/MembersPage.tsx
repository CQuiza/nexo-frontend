import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { UserPlus, Users } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { useDependencies } from '@/features/settings/api'
import {
  useInvitations,
  useInvite,
  useMembers,
  useResetMemberTotp,
  useUpdateMember,
} from './api'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { useToast } from '@/shared/ui/toast-context'

const FIELD = 'h-9 rounded-md border border-navy-200 bg-white px-2 text-sm'

export function MembersPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const canManage = auth.hasPermission('member:manage')
  const isOrgAdmin = Boolean(auth.membership?.is_org_admin) || auth.roles.includes('org_admin')
  const canResetTotp = canManage && isOrgAdmin
  const members = useMembers()
  const invitations = useInvitations()
  const dependencies = useDependencies()
  const invite = useInvite()
  const update = useUpdateMember()
  const resetTotp = useResetMemberTotp()
  const { pushToast } = useToast()
  const [email, setEmail] = useState('')
  const [orgAdmin, setOrgAdmin] = useState(false)
  const [dependency, setDependency] = useState('')
  const [resetTarget, setResetTarget] = useState<{ userId: string; email: string } | null>(null)
  const [resetPassword, setResetPassword] = useState('')
  const [resetReason, setResetReason] = useState('')
  const [resetError, setResetError] = useState<string | null>(null)

  async function submitInvite(event: FormEvent) {
    event.preventDefault()
    try {
      const created = await invite.mutateAsync({
        email,
        is_org_admin: orgAdmin,
        dependency_id: dependency || null,
      })
      pushToast({
        title: 'Invitación enviada',
        description: created.dev_token ? `Token dev: ${created.dev_token}` : undefined,
        variant: 'success',
      })
      setEmail('')
      setOrgAdmin(false)
    } catch (exc) {
      pushToast({ title: 'No se pudo invitar', description: exc instanceof Error ? exc.message : undefined, variant: 'error' })
    }
  }

  async function submitResetTotp(event: FormEvent) {
    event.preventDefault()
    if (!resetTarget) return
    setResetError(null)
    try {
      await resetTotp.mutateAsync({
        user_id: resetTarget.userId,
        password: resetPassword,
        reason: resetReason.trim(),
      })
      pushToast({
        title: 'TOTP restablecido',
        description: `${resetTarget.email} deberá configurarlo en su próximo acceso.`,
        variant: 'success',
      })
      const selfReset = resetTarget.userId === auth.user?.id
      setResetTarget(null)
      setResetPassword('')
      setResetReason('')
      if (selfReset) {
        await auth.logout()
        navigate('/login', { replace: true })
      }
    } catch (exc) {
      setResetError(exc instanceof Error ? exc.message : 'No se pudo restablecer el TOTP.')
    }
  }

  async function changeStatus(id: string, status: string) {
    try {
      await update.mutateAsync({ id, body: { status } })
      pushToast({ title: 'Miembro actualizado', variant: 'success' })
    } catch (exc) {
      pushToast({ title: 'No se pudo actualizar', description: exc instanceof Error ? exc.message : undefined, variant: 'error' })
    }
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">Ajustes</p>
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-ink-900">
          <Users className="h-5 w-5 text-gold" aria-hidden />
          Usuarios y miembros
        </h2>
        <p className="mt-1 text-sm text-navy-500">Invita, suspende y administra el acceso al tenant.</p>
      </header>

      {canManage ? (
        <form onSubmit={submitInvite} className="grid gap-3 rounded-xl bg-white p-5 shadow-card md:grid-cols-[1fr_auto_220px_auto]">
          <Input label="Correo" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label className="flex items-end gap-2 pb-2 text-sm text-navy-700">
            <input type="checkbox" checked={orgAdmin} onChange={(e) => setOrgAdmin(e.target.checked)} />
            Admin de organización
          </label>
          <label className="text-sm text-navy-700">
            Dependencia
            <select className={`${FIELD} mt-1 w-full`} value={dependency} onChange={(e) => setDependency(e.target.value)}>
              <option value="">Todas</option>
              {(dependencies.data ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <div className="flex items-end">
            <Button type="submit" loading={invite.isPending}><UserPlus className="h-4 w-4" aria-hidden />Invitar</Button>
          </div>
        </form>
      ) : null}

      <section className="overflow-hidden rounded-xl bg-white shadow-card">
        <h3 className="border-b border-navy-50 px-5 py-3 text-sm font-bold text-navy-900">Miembros</h3>
        {members.isLoading ? <p className="p-5 text-sm text-navy-500">Cargando…</p> : null}
        <table className="w-full text-left text-sm">
          <thead className="border-b border-navy-50 text-[11px] uppercase text-navy-400">
            <tr><th className="px-5 py-2">Usuario</th><th className="px-3 py-2">Rol</th><th className="px-3 py-2">Estado</th><th className="px-5 py-2 text-right">Acción</th></tr>
          </thead>
          <tbody>
            {(members.data ?? []).map((member) => (
              <tr key={member.membership_id} className="border-b border-navy-50 last:border-0">
                <td className="px-5 py-3"><p className="font-semibold text-navy-800">{member.full_name}</p><p className="text-xs text-navy-400">{member.email}</p></td>
                <td className="px-3 py-3 text-navy-600">{member.is_org_admin ? 'Admin organización' : member.roles.map((r) => r.role_key).filter(Boolean).join(', ') || 'Miembro'}</td>
                <td className="px-3 py-3"><span className="rounded-full bg-navy-50 px-2 py-0.5 text-[11px]">{member.status}</span></td>
                <td className="px-5 py-3 text-right">
                  {canManage ? (
                    <div className="flex items-center justify-end gap-2">
                      <select className={FIELD} value={member.status} onChange={(e) => void changeStatus(member.membership_id, e.target.value)}>
                        <option value="active">Activo</option><option value="suspended">Suspendido</option><option value="invited">Invitado</option>
                      </select>
                      {canResetTotp && member.user_id !== auth.user?.id ? (
                        <button
                          type="button"
                          className="text-xs font-semibold text-accent-700 hover:underline"
                          onClick={() => {
                            setResetError(null)
                            setResetPassword('')
                            setResetReason('')
                            setResetTarget({ userId: member.user_id, email: member.email })
                          }}
                        >
                          Reset TOTP
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="overflow-hidden rounded-xl bg-white shadow-card">
        <h3 className="border-b border-navy-50 px-5 py-3 text-sm font-bold text-navy-900">Invitaciones pendientes</h3>
        {(invitations.data ?? []).length === 0 ? <p className="p-5 text-sm text-navy-500">Sin invitaciones.</p> : null}
        {(invitations.data ?? []).map((item) => (
          <div key={item.id} className="flex items-center justify-between border-b border-navy-50 px-5 py-3 text-sm last:border-0">
            <span className="text-navy-700">{item.email}</span>
            <span className="text-xs text-navy-400">expira {item.expires_at ? new Date(item.expires_at).toLocaleDateString('es-MX') : '—'}</span>
          </div>
        ))}
      </section>

      {resetTarget ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-navy-900/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-totp-title"
            className="w-full max-w-md rounded-xl bg-white p-5 shadow-card"
          >
            <h3 id="reset-totp-title" className="text-lg font-bold text-navy-900">
              Restablecer TOTP
            </h3>
            <p className="mt-1 text-sm text-navy-500">
              Se revocarán las sesiones de <strong>{resetTarget.email}</strong> y deberá configurar
              un autenticador nuevo.
            </p>
            <form className="mt-4 space-y-3" onSubmit={submitResetTotp}>
              <Input
                label="Tu contraseña"
                type="password"
                autoComplete="current-password"
                value={resetPassword}
                onChange={(event) => setResetPassword(event.target.value)}
                required
              />
              <label className="block text-sm font-medium text-navy-700">
                Motivo
                <textarea
                  className="mt-1 w-full rounded-md border border-navy-200 px-3 py-2 text-sm"
                  rows={3}
                  minLength={10}
                  maxLength={500}
                  value={resetReason}
                  onChange={(event) => setResetReason(event.target.value)}
                  required
                />
              </label>
              <label className="flex items-start gap-2 text-sm text-navy-700">
                <input type="checkbox" required className="mt-1" />
                Confirmo que restablezco el TOTP de {resetTarget.email}.
              </label>
              {resetError ? (
                <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">{resetError}</p>
              ) : null}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={() => setResetTarget(null)}>
                  Cancelar
                </Button>
                <Button type="submit" loading={resetTotp.isPending}>
                  Restablecer TOTP
                </Button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </div>
  )
}
