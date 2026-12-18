import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Field } from '@/modules/common/components/field'
import { SummaryStrip } from '@/modules/common/components/summary-strip'
import { todayIso } from '@/modules/common/model/constants'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import { addDays } from '../model/complaint.rules'
import {
  type ComplaintDetail,
  RESOLVE_OUTCOMES,
  type ResolvePayload,
} from '../model/types'
import { FieldError, FormDialog, RadioCard } from './form-dialog'

type Outcome = ResolvePayload['outcome']

/** "ສະຫຼຸບການແກ້ໄຂ": outcome, summary *, actions *, a due date and "tell the business". */
export function ResolveDialog({
  open,
  c,
  busy,
  onCancel,
  onSave,
}: {
  open: boolean
  c: ComplaintDetail
  busy: boolean
  onCancel: () => void
  onSave: (v: ResolvePayload) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const [outcome, setOutcome] = useState<Outcome>('SUBSTANTIATED')
  const [summary, setSummary] = useState('')
  const [actions, setActions] = useState('')
  const [due, setDue] = useState(addDays(todayIso(), 14))
  const [notify, setNotify] = useState(Boolean(c.business))
  const [tried, setTried] = useState(false)
  const bad = !summary.trim() || !actions.trim()

  const save = () => {
    if (bad) return setTried(true)
    onSave({
      outcome,
      summary: summary.trim(),
      actions: actions.trim(),
      action_due: due || null,
      notify,
    })
  }
  return (
    <FormDialog
      open={open}
      wide
      title={k('dialog.resolveTitle')}
      confirm={k('dialog.resolveBtn')}
      busy={busy}
      onCancel={onCancel}
      onConfirm={save}
    >
      <SummaryStrip
        cells={[
          { label: k('dialog.assignTarget'), value: c.code },
          {
            label: k('dialog.statusLabel'),
            value: k('dialog.statusMove', { from: k(`status.${c.status}`) }),
          },
        ]}
      />
      <div className="space-y-2">
        <p className="m-0 font-semibold text-sm">{k('dialog.outcomeLabel')}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {RESOLVE_OUTCOMES.map((o) => (
            <RadioCard
              key={o}
              pressed={outcome === o}
              onClick={() => setOutcome(o)}
            >
              <b>{k(`outcome.${o}`)}</b>
            </RadioCard>
          ))}
        </div>
      </div>
      <Field label={`${k('dialog.summary')} *`} htmlFor="res-summary">
        <Textarea
          id="res-summary"
          rows={3}
          aria-invalid={tried && !summary.trim()}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
      </Field>
      <Field label={`${k('dialog.actions')} *`} htmlFor="res-actions">
        <Textarea
          id="res-actions"
          rows={3}
          aria-invalid={tried && !actions.trim()}
          value={actions}
          onChange={(e) => setActions(e.target.value)}
        />
      </Field>
      <Field label={k('dialog.actionDue')} htmlFor="res-due">
        <Input
          id="res-due"
          type="date"
          min={todayIso()}
          value={due}
          onChange={(e) => setDue(e.target.value)}
        />
      </Field>
      {c.business && (
        <label htmlFor="c-notify" className="flex items-center gap-2 text-sm">
          <Checkbox
            id="c-notify"
            checked={notify}
            onCheckedChange={(v) => setNotify(v === true)}
          />
          {k('dialog.notify')}
        </label>
      )}
      {tried && bad && <FieldError>{k('dialog.resolveRequired')}</FieldError>}
    </FormDialog>
  )
}
