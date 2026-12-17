import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ConfirmDialog } from '@/modules/common/components/confirm-dialog'
import { Checkbox } from '@/shared/components/ui/checkbox'
import type { Job } from '../model/types'

/** The last check before writing: the numbers, and "ຂ້ອຍກວດຕົວເລກແລ້ວ…" must be ticked. */
export function CommitDialog({
  job,
  open,
  busy,
  onCancel,
  onConfirm,
}: {
  job: Job
  open: boolean
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  const [ack, setAck] = useState(false)
  const ackId = useId()
  const p = job.plan
  const lines: [string, string | number][] = [
    [k('confirm.type'), k(`type.${job.type}`)],
    [k('confirm.file'), job.file_name],
    [k('confirm.create'), p.create],
    [k('confirm.update'), p.update],
    [k('confirm.skipDup'), p.skip],
    [k('confirm.invalid'), job.counts.invalid],
  ]
  return (
    <ConfirmDialog
      open={open}
      title={k('confirm.title', { count: p.create + p.update })}
      text={k(`typeEffect.${job.type}`)}
      confirm={k('confirm.run')}
      busy={busy}
      confirmDisabled={!ack}
      onCancel={() => {
        setAck(false)
        onCancel()
      }}
      onConfirm={onConfirm}
    >
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg border p-3 text-sm">
        {lines.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="m-0 text-right font-semibold tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <label htmlFor={ackId} className="flex items-start gap-2 text-sm">
        <Checkbox
          id={ackId}
          checked={ack}
          onCheckedChange={(v) => setAck(v === true)}
          className="mt-0.5"
        />
        {k('confirm.ack')}
      </label>
    </ConfirmDialog>
  )
}
