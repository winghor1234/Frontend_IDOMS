import { Building2, FileCheck2, Wallet } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Field,
  FormGrid,
  SimpleSelect,
} from '@/modules/common/components/field'
import { dmy } from '@/modules/common/model/constants'
import { ProjectPicker } from '@/modules/projects/components/project-picker'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import type { useObligationForm } from '../../hooks/use-obligation-form'
import { EvidenceList } from '../evidence-list'

type Form = ReturnType<typeof useObligationForm>

/** A numbered form card with its icon tile (design `Obl` form `.sec`). */
function Section({
  n,
  icon: Icon,
  title,
  hint,
  children,
}: {
  n: number
  icon: typeof Building2
  title: string
  hint: string
  children: ReactNode
}) {
  return (
    <section className="rounded-lg border bg-card p-5">
      <header className="mb-4 flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Icon aria-hidden className="size-5" />
        </span>
        <div>
          <h2 className="m-0 font-bold text-base">
            {n}. {title}
          </h2>
          <p className="m-0 text-muted-foreground text-sm">{hint}</p>
        </div>
      </header>
      {children}
    </section>
  )
}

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
    <Section n={1} icon={Building2} title={k('s1')} hint={k('s1Hint')}>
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
      </FormGrid>
      <p className="mt-2 mb-0 text-muted-foreground text-xs">
        {k('periodHint')}
      </p>
    </Section>
  )
}

/** 2. ຍອດ ແລະກຳນົດຊຳລະ — amount (whole kip), due date after today, note. */
export function AmountSection({ form }: { form: Form }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.form',
  })
  const { values, set } = form
  return (
    <Section n={2} icon={Wallet} title={k('s2')} hint={k('s2Hint')}>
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
    </Section>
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
    <Section n={3} icon={FileCheck2} title={k('s3')} hint={k('s3Hint')}>
      <EvidenceList evidence={form.evidence} canAdd canRemove={canRemove} />
    </Section>
  )
}
