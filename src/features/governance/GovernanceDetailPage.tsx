import { useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  GitPullRequest,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import {
  useAddComment,
  useApproveChangeset,
  useCancelChangeset,
  useChangeset,
  useDatasetVersions,
  useDiff,
  usePublishChangeset,
  useRejectChangeset,
  useRebaseChangeset,
  useReopenChangeset,
  useRollback,
  useStartReview,
  useSubmitChangeset,
  type DiffItem,
} from './api'
import { Button } from '@/shared/ui/Button'
import { useToast } from '@/shared/ui/toast-context'

const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-navy-100 text-navy-600',
  submitted: 'bg-amber-50 text-amber-700',
  in_review: 'bg-info/10 text-info',
  approved: 'bg-success/10 text-success',
  applied: 'bg-plaza-100 text-plaza-800',
  rejected: 'bg-danger/10 text-danger',
  stale: 'bg-orange-50 text-orange-700',
  cancelled: 'bg-navy-100 text-navy-400',
}

const CLASS_STYLES: Record<string, string> = {
  added: 'bg-success/10 text-success',
  changed: 'bg-amber-50 text-amber-700',
  removed: 'bg-danger/10 text-danger',
  unchanged: 'bg-navy-100 text-navy-500',
}

export function GovernanceDetailPage() {
  const { changesetId } = useParams<{ changesetId: string }>()
  const auth = useAuth()
  const navigate = useNavigate()
  const detail = useChangeset(changesetId)
  const [offset, setOffset] = useState(0)
  const [classification, setClassification] = useState('')
  const diff = useDiff(changesetId, offset)
  const submit = useSubmitChangeset(changesetId)
  const startReview = useStartReview(changesetId)
  const approve = useApproveChangeset(changesetId)
  const reject = useRejectChangeset(changesetId)
  const reopen = useReopenChangeset(changesetId)
  const rebase = useRebaseChangeset(changesetId)
  const cancel = useCancelChangeset(changesetId)
  const publish = usePublishChangeset(changesetId)
  const addComment = useAddComment(changesetId)
  const rollback = useRollback()
  const { pushToast } = useToast()

  const [modal, setModal] = useState<'submit' | 'reject' | 'rollback' | null>(null)
  const [summary, setSummary] = useState('')
  const [reason, setReason] = useState('')
  const [targetVersion, setTargetVersion] = useState('')
  const [emergency, setEmergency] = useState(false)
  const [comment, setComment] = useState('')
  const [error, setError] = useState<string | null>(null)

  const changeset = detail.data?.changeset
  const versions = useDatasetVersions(changeset?.dataset_id ?? null)
  const canApprove = auth.hasPermission('governance:approve')
  const canSubmit = auth.hasPermission('governance:submit')
  const isAuthor = changeset?.is_author ?? false
  const isOrgAdmin = Boolean(auth.membership?.is_org_admin || auth.roles.includes('org_admin'))
  const canManageChangeset = isAuthor || isOrgAdmin

  const items = useMemo(() => {
    const all = diff.data?.items ?? []
    return classification ? all.filter((item) => item.classification === classification) : all
  }, [diff.data?.items, classification])

  if (detail.isLoading) return <p className="text-sm text-navy-500">Cargando changeset…</p>
  if (detail.error || !changeset) {
    return (
      <div className="rounded-xl bg-white p-6 text-sm text-red-700 shadow-card">
        {detail.error instanceof Error ? detail.error.message : 'Changeset no encontrado.'}
      </div>
    )
  }

  async function run(action: () => Promise<unknown>, success: string) {
    setError(null)
    try {
      await action()
      pushToast({ title: success, variant: 'success' })
      setModal(null)
      setSummary('')
      setReason('')
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'La operación falló.')
    }
  }

  async function publishNow() {
    if (!window.confirm('¿Publicar el changeset aprobado? Se creará una nueva versión.')) return
    try {
      await publish.mutateAsync(undefined)
      pushToast({ title: 'Changeset publicado', variant: 'success' })
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'No se pudo publicar.')
    }
  }

  async function performRollback() {
    if (!changeset || !targetVersion) return
    try {
      const result = await rollback.mutateAsync({
        datasetId: changeset.dataset_id,
        targetVersionId: targetVersion,
        reason,
        emergency,
      })
      pushToast({ title: 'Changeset de rollback creado', variant: 'success' })
      navigate(`/gestion/gobernanza/${result.changeset.id}`)
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'No se pudo crear el rollback.')
    }
  }

  const schemaDiff = diff.data?.summary?.schema as
    | { added?: string[]; removed?: string[]; modified?: string[] }
    | undefined

  return (
    <div className="space-y-6">
      <Link
        to="/gestion/gobernanza"
        className="inline-flex items-center gap-1 text-sm text-navy-500 hover:text-navy-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Volver a gobernanza
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">
            {changeset.dataset_name} · {changeset.source}
          </p>
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-ink-900">
            <GitPullRequest className="h-5 w-5 text-gold" aria-hidden />
            {changeset.title || 'Changeset'}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-navy-500">{changeset.summary || 'Sin resumen.'}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[changeset.status] ?? 'bg-navy-100'}`}
            >
              {changeset.status}
            </span>
            <span className="text-xs text-navy-400">
              base {changeset.base_version_id?.slice(0, 8) ?? '—'} · actualizado{' '}
              {new Date(changeset.updated_at).toLocaleString('es-MX')}
            </span>
            {changeset.rejection_reason ? (
              <span className="text-xs text-red-700">Motivo: {changeset.rejection_reason}</span>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {changeset.status === 'draft' && isAuthor && canSubmit ? (
            <Button onClick={() => setModal('submit')}>
              <Send className="h-4 w-4" aria-hidden />
              Enviar a revisión
            </Button>
          ) : null}
          {['submitted', 'in_review'].includes(changeset.status) && canApprove && !isAuthor ? (
            <>
              {changeset.status === 'submitted' ? (
                <Button
                  variant="secondary"
                  onClick={() => void run(() => startReview.mutateAsync(undefined), 'Revisión iniciada')}
                >
                  Iniciar revisión
                </Button>
              ) : null}
              <Button
                onClick={() => void run(() => approve.mutateAsync(undefined), 'Changeset aprobado')}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden />
                Aprobar
              </Button>
              <Button variant="danger" onClick={() => setModal('reject')}>
                <XCircle className="h-4 w-4" aria-hidden />
                Rechazar
              </Button>
            </>
          ) : null}
          {changeset.status === 'approved' && canApprove && !isAuthor ? (
            <Button onClick={() => void publishNow()} loading={publish.isPending}>
              Publicar
            </Button>
          ) : null}
          {changeset.status === 'stale' && canManageChangeset ? (
            <Button
              onClick={() => void run(() => rebase.mutateAsync(undefined), 'Changeset rebasado')}
            >
              Rebase
            </Button>
          ) : null}
          {['rejected', 'stale'].includes(changeset.status) && canManageChangeset ? (
            <Button
              variant="secondary"
              onClick={() => void run(() => reopen.mutateAsync(undefined), 'Changeset reabierto')}
            >
              Reabrir
            </Button>
          ) : null}
          {['draft', 'rejected', 'stale'].includes(changeset.status) && canManageChangeset ? (
            <Button
              variant="ghost"
              onClick={() => void run(() => cancel.mutateAsync(undefined), 'Changeset cancelado')}
            >
              Cancelar
            </Button>
          ) : null}
          {canApprove && changeset.status === 'applied' ? (
            <Button variant="secondary" onClick={() => setModal('rollback')}>
              <RotateCcw className="h-4 w-4" aria-hidden />
              Rollback
            </Button>
          ) : null}
        </div>
      </header>

      {error ? <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">{error}</p> : null}
      {changeset.status === 'stale' ? (
        <p className="rounded-md bg-orange-50 p-3 text-sm text-orange-800">
          La versión base cambió. Usa «Rebase» para recalcular el changeset contra la versión
          vigente.
        </p>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-5">
        {[
          ['Añadidas', diff.data?.summary?.added ?? 0],
          ['Cambiadas', diff.data?.summary?.changed ?? 0],
          ['Eliminadas', diff.data?.summary?.removed ?? 0],
          ['Sin cambios', diff.data?.summary?.unchanged ?? 0],
          ['Con errores', diff.data?.summary?.invalid ?? 0],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-xl bg-white p-4 text-center shadow-card">
            <p className="text-[11px] uppercase tracking-wide text-navy-400">{String(label)}</p>
            <p className="mt-1 text-xl font-bold text-navy-900">{String(value)}</p>
          </div>
        ))}
      </section>

      {schemaDiff &&
      (schemaDiff.added?.length || schemaDiff.removed?.length || schemaDiff.modified?.length) ? (
        <section className="rounded-xl bg-white p-5 text-sm shadow-card">
          <h3 className="mb-2 text-base font-bold text-navy-900">Cambios de esquema</h3>
          <p className="text-navy-600">
            Añadidos: {(schemaDiff.added ?? []).join(', ') || '—'} · Eliminados:{' '}
            {(schemaDiff.removed ?? []).join(', ') || '—'} · Modificados:{' '}
            {(schemaDiff.modified ?? []).join(', ') || '—'}
          </p>
        </section>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <section className="rounded-xl bg-white p-5 shadow-card">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-navy-900">Diff de registros</h3>
            <select
              className="h-9 rounded-md border border-navy-200 px-2 text-sm"
              value={classification}
              onChange={(event) => setClassification(event.target.value)}
            >
              <option value="">Todas</option>
              <option value="added">Añadidas</option>
              <option value="changed">Cambiadas</option>
              <option value="removed">Eliminadas</option>
              <option value="unchanged">Sin cambios</option>
            </select>
          </div>
          {diff.isLoading ? <p className="text-sm text-navy-500">Cargando diff…</p> : null}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-navy-100 text-[11px] uppercase text-navy-400">
                <tr>
                  <th className="py-2">Fila</th>
                  <th className="py-2">Clasificación</th>
                  <th className="py-2">Clave</th>
                  <th className="py-2">Cambios</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item: DiffItem) => (
                  <tr key={`${item.row_number}-${item.record_key}`} className="border-b border-navy-50">
                    <td className="py-2 font-mono text-xs">{item.row_number}</td>
                    <td className="py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${CLASS_STYLES[item.classification] ?? 'bg-navy-100'}`}
                      >
                        {item.classification}
                      </span>
                    </td>
                    <td className="py-2 font-mono text-xs text-navy-600">{item.record_key}</td>
                    <td className="py-2 text-xs text-navy-500">
                      {item.changed_fields.length
                        ? item.changed_fields
                            .map(
                              (change) =>
                                `${String(change.field)}: ${JSON.stringify(change.before)} → ${JSON.stringify(change.after)}`,
                            )
                            .join(' · ')
                        : item.operation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex justify-between text-xs text-navy-500">
            <span>{diff.data?.total ?? 0} filas</span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - 50))}
              >
                Anterior
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={offset + 50 >= (diff.data?.total ?? 0)}
                onClick={() => setOffset(offset + 50)}
              >
                Siguiente
              </Button>
            </div>
          </div>
        </section>

        <section className="space-y-3 rounded-xl bg-white p-5 shadow-card">
          <h3 className="text-base font-bold text-navy-900">Comentarios</h3>
          <div className="max-h-64 space-y-2 overflow-y-auto">
            {(detail.data?.comments ?? []).length === 0 ? (
              <p className="text-sm text-navy-400">Sin comentarios.</p>
            ) : null}
            {(detail.data?.comments ?? []).map((item) => (
              <div key={item.id} className="rounded-md bg-navy-50 p-2 text-sm">
                <p className="text-[11px] text-navy-400">
                  {item.author_label ?? 'usuario'} ·{' '}
                  {new Date(item.created_at).toLocaleString('es-MX')}
                </p>
                <p className="text-navy-700">{item.body}</p>
              </div>
            ))}
          </div>
          <textarea
            className="w-full rounded-md border border-navy-200 px-3 py-2 text-sm"
            rows={3}
            placeholder="Escribe un comentario…"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
          <Button
            size="sm"
            variant="secondary"
            disabled={!comment.trim()}
            loading={addComment.isPending}
            onClick={() =>
              void run(async () => {
                await addComment.mutateAsync(comment)
                setComment('')
              }, 'Comentario agregado')
            }
          >
            Comentar
          </Button>
        </section>
      </div>

      {modal === 'submit' ? (
        <Modal title="Enviar a revisión" onClose={() => setModal(null)}>
          <textarea
            className="w-full rounded-md border border-navy-200 px-3 py-2 text-sm"
            rows={4}
            placeholder="Resumen del cambio"
            value={summary}
            onChange={(event) => setSummary(event.target.value)}
          />
          <Button
            className="mt-3"
            disabled={summary.trim().length < 5}
            loading={submit.isPending}
            onClick={() => void run(() => submit.mutateAsync({ summary }), 'Enviado a revisión')}
          >
            Enviar
          </Button>
        </Modal>
      ) : null}

      {modal === 'reject' ? (
        <Modal title="Rechazar changeset" onClose={() => setModal(null)}>
          <textarea
            className="w-full rounded-md border border-navy-200 px-3 py-2 text-sm"
            rows={4}
            placeholder="Motivo del rechazo"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          <Button
            variant="danger"
            className="mt-3"
            disabled={reason.trim().length < 3}
            loading={reject.isPending}
            onClick={() => void run(() => reject.mutateAsync({ reason }), 'Changeset rechazado')}
          >
            Rechazar
          </Button>
        </Modal>
      ) : null}

      {modal === 'rollback' ? (
        <Modal title="Rollback a una versión anterior" onClose={() => setModal(null)}>
          <label className="block text-sm text-navy-700">
            Versión objetivo
            <select
              className="mt-1 h-10 w-full rounded-md border border-navy-200 px-3 text-sm"
              value={targetVersion}
              onChange={(event) => setTargetVersion(event.target.value)}
            >
              <option value="">Selecciona…</option>
              {(versions.data ?? []).map((version) => (
                  <option key={version.id} value={version.id}>
                    v{version.version_number} · {version.status}
                  </option>
                ))}
            </select>
          </label>
          <textarea
            className="mt-3 w-full rounded-md border border-navy-200 px-3 py-2 text-sm"
            rows={3}
            placeholder="Motivo del rollback"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          {isOrgAdmin ? (
            <label className="mt-3 flex items-center gap-2 text-sm text-navy-700">
              <input
                type="checkbox"
                checked={emergency}
                onChange={(event) => setEmergency(event.target.checked)}
              />
              Emergencia (aprobación automática auditada)
            </label>
          ) : null}
          <Button
            className="mt-3"
            variant="danger"
            disabled={!targetVersion || reason.trim().length < 5}
            loading={rollback.isPending}
            onClick={() => void performRollback()}
          >
            Crear rollback
          </Button>
        </Modal>
      ) : null}
    </div>
  )
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string
  children: ReactNode
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-navy-900/50 p-4">
      <div className="mt-16 w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold text-navy-900">{title}</h3>
          <Button variant="ghost" onClick={onClose}>
            Cerrar
          </Button>
        </div>
        {children}
      </div>
    </div>
  )
}
