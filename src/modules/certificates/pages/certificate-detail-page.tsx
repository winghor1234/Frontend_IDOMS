import { useParams, useSearch } from '@tanstack/react-router'
import { Ban, Download, Printer } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { DetailTitle } from '@/modules/common/components/detail-title'
import { dmy } from '@/modules/common/model/constants'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useCertificateAction, useCertificateQuery } from '../api/queries'
import { CertificateDoc } from '../components/certificate-doc'
import { CertificateStatusChip } from '../components/certificate-status-chip'
import { RevokeDialog } from '../components/revoke-dialog'
import { canRevoke, isRevoked, issuedOn } from '../model/cert.rules'

/**
 * One certificate (design `Cert` document): revoke, PDF / print. "ດາວໂຫຼດ PDF" uses the browser's
 * print-to-PDF — no PDF library (SYSTEM-ANALYSIS-UXUI §6).
 */
export function CertificateDetailPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.certificates',
  })
  const { certificateId } = useParams({
    from: '/_app/certificates/$certificateId',
  })
  const { print } = useSearch({ from: '/_app/certificates/$certificateId' })
  const { data: c, isLoading, refetch } = useCertificateQuery(certificateId)
  const canIssue = useCan('certificates.issue')
  const act = useCertificateAction()
  const [revoking, setRevoking] = useState(false)
  const printable = !!c && !isRevoked(c)

  // The list's print icon lands here with ?print=true.
  useEffect(() => {
    if (print && printable) window.print()
  }, [print, printable])

  if (isLoading) return <LoadingState />
  if (!c)
    return (
      <EmptyState
        title={t('modules.common.loadError')}
        action={
          <Button onClick={() => refetch()}>{t('modules.common.retry')}</Button>
        }
      />
    )

  const revoke = async (reason: string) => {
    try {
      await act.mutateAsync({ kind: 'revoke', id: c.id, reason })
      setRevoking(false)
      toast.success(k('revoked', { no: c.code }))
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <div className="space-y-5">
      <div className="space-y-3 print:hidden">
        <DetailTitle
          listTo="/certificates"
          listSearch={{ tab: 'issued' }}
          listLabel={k('title')}
          current={c.code}
          backLabel={k('title')}
          title={
            <span className="flex flex-wrap items-center gap-2">
              {c.code}
              <CertificateStatusChip status={c.status} />
            </span>
          }
          sub={k('sub', { company: c.company.name, date: dmy(issuedOn(c)) })}
          actions={
            <>
              {canRevoke(c, canIssue) && (
                <Button
                  variant="outline"
                  className="border-destructive text-destructive"
                  onClick={() => setRevoking(true)}
                >
                  <Ban className="mr-2 size-4" />
                  {k('revoke')}
                </Button>
              )}
              <Button
                variant="outline"
                disabled={!printable}
                onClick={() => window.print()}
              >
                <Download className="mr-2 size-4" />
                {k('pdf')}
              </Button>
              <Button disabled={!printable} onClick={() => window.print()}>
                <Printer className="mr-2 size-4" />
                {k('print')}
              </Button>
            </>
          }
        />
        {isRevoked(c) && (
          <Banner tone="bad" icon={Ban}>
            <b>{k('revokedBanner')}</b>{' '}
            {k('revokedWhy', { reason: c.revoked_reason ?? '—' })}
          </Banner>
        )}
      </div>
      <CertificateDoc c={c} />
      <RevokeDialog
        c={c}
        open={revoking}
        busy={act.isPending}
        onCancel={() => setRevoking(false)}
        onConfirm={revoke}
      />
    </div>
  )
}
