import { useTranslation } from 'react-i18next'
import { useApprovalPreview } from '../api/queries'
import { approverText } from '../model/preview.rules'

/**
 * Who decides a new request of `type` first and in how many days, as the published workflow
 * (or the built-in chain) says — ready to print ("…" while loading).
 */
export function useFirstApprovers(type: string, enabled = true) {
  const { t } = useTranslation()
  const { data } = useApprovalPreview(type, enabled)
  if (!data) return { who: '…', days: '…', slaDays: null }
  return {
    who: approverText(data.approvers),
    days: data.sla_days
      ? t('modules.approvals.preview.within', { count: data.sla_days })
      : '—',
    slaDays: data.sla_days,
  }
}
