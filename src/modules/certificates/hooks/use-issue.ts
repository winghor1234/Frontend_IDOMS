import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { useCertificateAction } from '../api/queries'
import type { CertificateReadyItem } from '../model/types'

/** The issue dialog's state: pick a ready row → confirm → open the new certificate. */
export function useIssue() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const act = useCertificateAction()
  const [pick, setPick] = useState<CertificateReadyItem | null>(null)

  const confirm = async () => {
    if (!pick) return
    try {
      const c = await act.mutateAsync({ kind: 'issue', obligationId: pick.id })
      setPick(null)
      toast.success(t('modules.certificates.issued', { no: c.code }))
      navigate({
        to: '/certificates/$certificateId',
        params: { certificateId: c.id },
      })
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return {
    pick,
    open: setPick,
    cancel: () => setPick(null),
    confirm,
    busy: act.isPending,
  }
}
