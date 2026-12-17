import { useTranslation } from 'react-i18next'

import { ConfirmDialog } from '@/modules/common/components/confirm-dialog'
import { SummaryStrip } from '@/modules/common/components/summary-strip'
import { kip } from '@/modules/common/model/constants'
import type { CertificateReadyItem } from '../model/types'

/** "ອອກໃບຢັ້ງຢືນ" confirm: what will be printed — it can't be edited afterwards. */
export function IssueDialog({
  item,
  busy,
  onCancel,
  onConfirm,
}: {
  item: CertificateReadyItem | null
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.certificates',
  })
  return (
    <ConfirmDialog
      open={!!item}
      title={k('issueTitle')}
      text={k('issueText')}
      confirm={k('issue')}
      busy={busy}
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      {item && (
        <SummaryStrip
          cells={[
            { label: k('doc.payer'), value: item.company.name },
            { label: 'TIN', value: item.company.tin },
            { label: k('doc.obligation'), value: item.code },
            { label: k('doc.amount'), value: kip(item.amount) },
            {
              label: k('doc.receipt'),
              value: item.receipts.map((r) => r.no).join(', ') || '—',
            },
          ]}
        />
      )}
    </ConfirmDialog>
  )
}
