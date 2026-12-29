import { Building2, FileCheck2, Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  Field,
  FormGrid,
  SimpleSelect,
} from '@/modules/common/components/field'
import { FormSection } from '@/modules/common/components/form-section'
import { Pills } from '@/modules/common/components/pills'
import { dmy } from '@/modules/common/model/constants'
import { ProjectPicker } from '@/modules/projects/components/project-picker'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import type { useObligationForm } from '../../hooks/use-obligation-form'
import { EvidenceList } from '../evidence-list'

type Form = ReturnType<typeof useObligationForm>

/** 1. ໜ່ວຍທຸລະກິດ ແລະງວດ — the business (fixed once saved), the type and its cycle. */
export function BusinessSection({
  form,
  locked,
}: {
  form: Form
  locked: boolean
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.form',
  })
  const { values, set, pickType, types, period } = form
  return (
    <FormSection n={1} icon={Building2} title={k('s1')} hint={k('s1Hint')}>
      <FormGrid>
        <Field label={k('business')} full>
          <ProjectPicker
            value={values.project_id}
            onChange={(id) => set({ project_id: id })}
            placeholder={k('businessPick')}
            disabled={locked}
          />
        </Field>
        <Field label={k('type')} htmlFor="obl-type">
          <SimpleSelect
            id="obl-type"
            value={values.obligation_type_id}
            onChange={pickType}
            placeholder={k('typePick')}
            options={types.map((x) => ({ value: x.id, label: x.name }))}
          />
        </Field>
        <Field label={k('period')}>
          <p className="m-0 flex h-9 items-center rounded-md border bg-muted/40 px-3 text-sm tabular-nums">
            {period ? `${dmy(period.start)} – ${dmy(period.end)}` : '—'}
          </p>
        </Field>
        {form.cycleStart && <CycleStartField cycle={form.cycleStart} />}
      </FormGrid>
      <p className="mt-2 mb-0 text-muted-foreground text-xs">
        {k(
          form.anchored || form.cycleStart ? 'periodHintAnchored' : 'periodHint'
        )}
        {form.stopDate && ` ${k('stopHint', { date: dmy(form.stopDate) })}`}
      </p>
    </FormSection>
  )
}

/** ວັນເລີ່ມນັບງວດ of the business's first obligation: the head's approval day, or a chosen day. */
function CycleStartField({
  cycle,
}: {
  cycle: NonNullable<Form['cycleStart']>
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.form.cycle',
  })
  const { offered, choice, ok, pick } = cycle
  const min = offered.min_date ?? undefined
  return (
    <>
      <Pills
        label={k('label')}
        options={[
          { value: 'APPROVAL' as const, label: k('APPROVAL') },
          { value: 'CUSTOM' as const, label: k('CUSTOM') },
        ]}
        value={choice.mode}
        onChange={(mode) =>
          pick(
            mode === 'CUSTOM'
              ? { mode, date: choice.date ?? offered.date }
              : { mode }
          )
        }
        hint={k(choice.mode === 'APPROVAL' ? 'approvalHint' : 'customHint')}
      />
      {choice.mode === 'CUSTOM' && (
        <Field label={k('date')} htmlFor="obl-cycle-date">
          <Input
            id="obl-cycle-date"
            type="date"
            min={min}
            value={choice.date ?? ''}
            aria-invalid={!ok}
            onChange={(e) => pick({ mode: 'CUSTOM', date: e.target.value })}
          />
          {!ok && (
            <small className="text-destructive">
              {min ? k('beforeLicence', { date: dmy(min) }) : k('pickDate')}
            </small>
          )}
        </Field>
      )}
    </>
  )
}

/** 2. ຍອດ ແລະກຳນົດຊຳລະ — amount (whole kip), due date after today, note. */
export function AmountSection({ form }: { form: Form }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.form',
  })
  const { values, set } = form
  return (
    <FormSection n={2} icon={Wallet} title={k('s2')} hint={k('s2Hint')}>
      <FormGrid>
        <Field label={k('amount')} htmlFor="obl-amount">
          <Input
            id="obl-amount"
            inputMode="numeric"
            value={
              values.amount ? Number(values.amount).toLocaleString('en-US') : ''
            }
            onChange={(e) => set({ amount: e.target.value.replace(/\D/g, '') })}
          />
        </Field>
        <Field label={k('due')} htmlFor="obl-due">
          <Input
            id="obl-due"
            type="date"
            value={values.due_date}
            onChange={(e) => set({ due_date: e.target.value })}
          />
          {form.duePeriod && (
            <small className="text-muted-foreground">
              {k('dueFromPeriod', { name: form.duePeriod.name })}
            </small>
          )}
        </Field>
        <Field label={k('note')} full htmlFor="obl-note">
          <Textarea
            id="obl-note"
            rows={3}
            maxLength={1000}
            value={values.note}
            onChange={(e) => set({ note: e.target.value })}
          />
        </Field>
      </FormGrid>
    </FormSection>
  )
}

/** 3. ຫຼັກຖານປະກອບ — at least one file before it can be sent for review. */
export function EvidenceSection({
  form,
  canRemove,
}: {
  form: Form
  canRemove: boolean
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.form',
  })
  return (
    <FormSection n={3} icon={FileCheck2} title={k('s3')} hint={k('s3Hint')}>
      <EvidenceList evidence={form.evidence} canAdd canRemove={canRemove} />
    </FormSection>
  )
}
