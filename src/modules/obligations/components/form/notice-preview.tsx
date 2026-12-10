import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useFirstApprovers } from '@/modules/approvals/hooks/use-first-approvers'
import { dmy, kip } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'

/** What the notice will say, as typed so far. */
export interface NoticeFacts {
  business: string
  type: string
  period: string
  amount: string
  due: string
}

/** The aside: "ຕົວຢ່າງໃບແຈ້ງພັນທະ" and "ຫຼັງຈາກສົ່ງ" (who decides, in how many days). */
export function NoticeAside({ facts }: { facts: NoticeFacts }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.form',
  })
  const { who, days } = useFirstApprovers('OBLIGATION_ISSUE')
  return (
    <aside className="space-y-4 lg:sticky lg:top-4">
      <section className="rounded-lg border bg-card p-5">
        <h2 className="mt-0 mb-3 font-bold text-sm">{k('preview')}</h2>
        <FactList
          rows={[
            [k('business'), facts.business],
            [k('type'), facts.type],
            [k('period'), facts.period],
            [k('amount'), facts.amount],
            [k('due'), facts.due],
          ]}
        />
      </section>
      <section className="rounded-lg border bg-card p-5 text-sm">
        <h2 className="mt-0 mb-2 font-bold text-sm">{k('after')}</h2>
        <p className="m-0 text-muted-foreground">
          {k('afterText', { who, days })}
        </p>
      </section>
    </aside>
  )
}

/** "ສົ່ງພັນທະໄປກວດກາ" — confirm with the business, amount, due date and approver. */
export function SubmitObligationDialog({
  facts,
  open,
  busy,
  onCancel,
  onConfirm,
}: {
  facts: NoticeFacts
  open: boolean
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.form',
  })
  const { who, days } = useFirstApprovers('OBLIGATION_ISSUE', open)
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{k('confirmTitle')}</DialogTitle>
        </DialogHeader>
        <FactList
          rows={[
            [k('business'), facts.business],
            [k('amount'), facts.amount],
            [k('due'), facts.due],
            [k('approver'), `${who} · ${days}`],
          ]}
        />
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={onCancel}>
            {t('modules.common.cancel')}
          </Button>
          <Button disabled={busy} onClick={onConfirm}>
            {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
            {k('send')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function FactList({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="m-0 text-right font-semibold">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}

/** The facts of the form for the preview and the dialog. */
export function noticeFacts(v: {
  business: string | undefined
  type: string | undefined
  period: { start: string; end: string } | undefined
  amount: string
  due: string
}): NoticeFacts {
  return {
    business: v.business ?? '',
    type: v.type ?? '',
    period: v.period ? `${dmy(v.period.start)} – ${dmy(v.period.end)}` : '',
    amount: Number(v.amount) > 0 ? kip(v.amount) : '',
    due: v.due ? dmy(v.due) : '',
  }
}
