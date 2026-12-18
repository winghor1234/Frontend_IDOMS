import { useTranslation } from 'react-i18next'

import { dmy, kip } from '@/modules/common/model/constants'
import { slaOf } from '../model/dashboard.rules'
import type { DashboardTask } from '../model/types'

/** A task's title, second line, action word and deadline texts (the server sends only data). */
export function useTaskText() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.overview.task',
  })

  const detailOf = (x: DashboardTask): string => {
    if (!x.detail) return ''
    if (x.kind === 'APPROVAL') return t(`modules.approvals.type.${x.detail}`)
    if (x.kind === 'COLLECT') return t(`modules.obligations.status.${x.detail}`)
    if (x.kind === 'AUDIT') return t(`modules.audits.type.${x.detail}`)
    return ''
  }

  return (x: DashboardTask) => {
    const vars = {
      code: x.code ?? '',
      label: x.label ?? '',
      detail: detailOf(x),
      step: x.step ? k(`step.${x.step}`) : '',
      n: x.count ?? 0,
      due: dmy(x.due),
    }
    const sla = slaOf(x)
    const parts = [x.amount ? kip(x.amount) : '', k(`sub.${x.kind}`, vars)]
    return {
      title: k(`title.${x.kind}`, vars),
      sub: parts.filter(Boolean).join(' · '),
      action: k(`action.${x.kind}`),
      sla: k(`sla.${sla.key}`, { n: sla.n }),
      slaLong:
        sla.key === 'late'
          ? k('slaLong.late', { n: sla.n })
          : k('slaLong.used', { used: x.used, total: x.total }),
    }
  }
}
