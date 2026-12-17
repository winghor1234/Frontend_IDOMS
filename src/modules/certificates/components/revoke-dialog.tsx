import { useTranslation } from 'react-i18next'

import { ReasonDialog } from '@/modules/common/components/reason-dialog'
import { SummaryStrip } from '@/modules/common/components/summary-strip'
import { kip } from '@/modules/common/model/constants'
import type { Certificate } from '../model/types'

/** "ຖອນໃບຢັ້ງຢືນ" — a reason is required; the number is never reused. */
export function RevokeDialog({
  c,
  open,
  busy,
  onCancel,
  onConfirm,
}: {
  c: Certificate
  open: boolean
  busy: boolean
  onCancel: () => void
  onConfirm: (reason: string) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.certificates',
  })
  return (
    <ReasonDialog
      open={open}
      title={k('revokeTitle', { no: c.code })}
      text={k('revokeText')}
      label={k('reason')}
      confirm={k('revoke')}
      danger
      busy={busy}
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      <SummaryStrip
        cells={[
          { label: k('doc.payer'), value: c.company.name },
          { label: k('doc.amount'), value: kip(c.amount) },
        ]}
      />
    </ReasonDialog>
  )
}
