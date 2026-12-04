import { Link, useParams } from '@tanstack/react-router'
import { ArrowLeft, Loader2, Printer } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { authStore } from '@/core/auth/auth-store'
import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { useCertificateAction, useCertificateQuery } from '../api/queries'
import {
  CertificateDoc,
  CertificateStatusChip,
} from '../components/certificate-doc'

/** One certificate: the printable document, and the head's sign / revoke buttons. */
export function CertificateDetailPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.certificates',
  })
  const { certificateId } = useParams({
    from: '/_app/certificates/$certificateId',
  })
  const {
    data: c,
    isLoading,
    isError,
    refetch,
  } = useCertificateQuery(certificateId)
  const canSign = useCan('certificates.sign')
  const userId = authStore((s) => s.user?.id)
  const act = useCertificateAction()
  const [revoking, setRevoking] = useState(false)
  const [reason, setReason] = useState('')

  if (isLoading) return <LoadingState />
  if (isError || !c)
    return (
      <EmptyState
        title={t('modules.common.loadError')}
        action={
          <Button onClick={() => refetch()}>{t('modules.common.retry')}</Button>
        }
      />
    )

  const own = c.prepared_by?.id === userId

  async function run(v: Parameters<typeof act.mutateAsync>[0], done: string) {
    try {
      await act.mutateAsync(v)
      toast.success(done)
      setRevoking(false)
      setReason('')
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/certificates">
            <ArrowLeft className="mr-2 h-4 w-4" /> {k('back')}
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <CertificateStatusChip status={c.status} />
          {c.obligation && (
            <Button asChild variant="outline">
              <Link
                to="/obligations/$obligationId"
                params={{ obligationId: c.obligation.id }}
              >
                {k('viewObligation')}
              </Link>
            </Button>
          )}
          {/* Any status prints; an unsigned or revoked one carries its watermark on paper. */}
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" /> {k('print')}
          </Button>
        </div>
      </div>

      {/* The head's card: sign or revoke (prototype has signature "ຫົວໜ້າ ຄະນະກົມ"). */}
      {c.status === 'PENDING_SIGN' && (
        <div className="space-y-2 rounded-xl border-2 border-primary bg-card p-4">
          <b>{k('waitingSign')}</b>
          <p className="m-0 text-muted-foreground text-sm">
            {k('preparedBy', { name: c.prepared_by?.name ?? '—' })}
          </p>
          {canSign ? (
            own ? (
              <p className="m-0 text-muted-foreground text-xs">
                {k('ownCertificate')}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={act.isPending}
                  onClick={() => run({ kind: 'sign', id: c.id }, k('signed'))}
                >
                  {act.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {k('sign')}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setRevoking((v) => !v)}
                >
                  {k('reject')}
                </Button>
              </div>
            )
          ) : null}
        </div>
      )}
      {c.status === 'ISSUED' && canSign && (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            className="text-red-600"
            onClick={() => setRevoking((v) => !v)}
          >
            {k('revoke')}
          </Button>
        </div>
      )}
      {revoking && (
        <div className="flex flex-wrap gap-2">
          <Input
            className="min-w-45 flex-1"
            placeholder={k('revokeReason')}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <Button
            variant="outline"
            className="text-red-600"
            disabled={!reason.trim() || act.isPending}
            onClick={() =>
              run(
                { kind: 'revoke', id: c.id, reason: reason.trim() },
                k('revokedDone')
              )
            }
          >
            {c.status === 'ISSUED' ? k('revoke') : k('reject')}
          </Button>
        </div>
      )}
      {c.status === 'REVOKED' && c.revoked_reason && (
        <p className="m-0 rounded-lg bg-red-50 p-3 text-red-700 text-sm dark:bg-red-950 dark:text-red-300">
          {k('revokedBecause', { reason: c.revoked_reason })}
        </p>
      )}

      <CertificateDoc c={c} />
    </div>
  )
}
