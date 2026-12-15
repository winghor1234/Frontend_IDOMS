import { Link, useSearch } from '@tanstack/react-router'
import { CheckCircle2, Lock } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useCan } from '@/core/permissions/permission-hooks'
import { ConfirmDialog } from '@/modules/common/components/confirm-dialog'
import { NoResults } from '@/modules/common/components/no-results'
import { kip } from '@/modules/common/model/constants'
import { PageHeader } from '@/shared/components/layout/page-header'
import { Button } from '@/shared/components/ui/button'
import {
  AmountSection,
  EvidenceSection,
  ObligationSection,
} from '../components/record-sections'
import { RecordSummary } from '../components/record-summary'
import { type RecordForm, useRecordForm } from '../hooks/use-record-form'

/** `/finance/record?obligation=` — ບັນທຶກການຊຳລະ (design `Fin` record). */
export function RecordPaymentPage() {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.finance.record',
  })
  const { obligation } = useSearch({ from: '/_app/finance/record' })
  const canRecord = useCan('payments.record')
  const [round, setRound] = useState(0)
  return (
    <div className="space-y-5 pb-24">
      <PageHeader title={k('title')} description={k('description')} />
      {canRecord ? (
        // Keyed so "ບັນທຶກອີກລາຍການ" starts from a clean form.
        <RecordFormView
          key={round}
          obligationId={round ? undefined : obligation}
          onAnother={() => setRound((n) => n + 1)}
        />
      ) : (
        <section className="rounded-lg border bg-card">
          <NoResults icon={Lock} title={k('locked')} text={k('lockedHint')} />
        </section>
      )}
    </div>
  )
}

function RecordFormView({
  obligationId,
  onAnother,
}: {
  obligationId?: string
  onAnother: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.finance.record',
  })
  const form = useRecordForm(obligationId)
  const [confirming, setConfirming] = useState(false)
  if (form.done) return <Done form={form} onAnother={onAnother} />
  return (
    <>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <ObligationSection form={form} />
          <AmountSection form={form} />
          <EvidenceSection form={form} />
        </div>
        <RecordSummary form={form} />
      </div>
      <SaveBar form={form} onSend={() => setConfirming(true)} />
      <ConfirmDialog
        open={confirming && !form.done}
        title={k('confirmTitle')}
        text={k('confirmText', {
          company: form.picked?.company ?? '',
          amount: kip(form.amount),
          ref: form.values.reference,
        })}
        confirm={k('confirm')}
        busy={form.busy}
        onCancel={() => setConfirming(false)}
        onConfirm={form.save}
      />
    </>
  )
}

/** "ບັນທຶກແລ້ວ — ລໍຖ້າຢືນຢັນ". */
function Done({
  form,
  onAnother,
}: {
  form: RecordForm
  onAnother: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.finance.record',
  })
  return (
    <section className="flex flex-col items-center gap-3 rounded-lg border bg-card px-4 py-12 text-center">
      <CheckCircle2 aria-hidden className="size-10 text-(--tone-ok)" />
      <h2 className="m-0 font-bold text-lg">{k('doneTitle')}</h2>
      <p className="m-0 text-muted-foreground">
        {k('doneText', {
          company: form.picked?.company ?? '',
          amount: kip(form.amount),
        })}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild>
          <Link to="/finance/payments" search={{ tab: 'PENDING_VERIFY' }}>
            {k('toPayments')}
          </Link>
        </Button>
        <Button variant="outline" onClick={onAnother}>
          {k('another')}
        </Button>
      </div>
    </section>
  )
}

/** Sticky bottom bar: what is still missing, cancel, send to finance. */
function SaveBar({ form, onSend }: { form: RecordForm; onSend: () => void }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.finance.record',
  })
  const missing = form.problems.map((p) => k(`problem.${p}`)).join(', ')
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 px-6 py-3 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
        <span className="mr-auto text-sm">
          {missing ? (
            <span className="text-(--tone-warn)">
              {k('lacking', { list: missing })}
            </span>
          ) : (
            <span className="text-(--tone-ok)">{k('ready')}</span>
          )}
        </span>
        <Button asChild variant="ghost">
          <Link to="/finance/payments">{k('cancel')}</Link>
        </Button>
        <Button disabled={missing !== '' || form.busy} onClick={onSend}>
          {k('save')}
        </Button>
      </div>
    </div>
  )
}
