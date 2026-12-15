import { useTranslation } from 'react-i18next'

import {
  Field,
  FormGrid,
  SimpleSelect,
} from '@/modules/common/components/field'
import { Pills } from '@/modules/common/components/pills'
import { SECTORS } from '@/modules/projects/model/types'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import { type PlanFormState, toggle } from '../hooks/use-plan-form'
import { ADVANCE_DAYS, DUE_DAYS } from '../model/period.rules'
import { PLAN_FREQUENCIES } from '../model/types'

function Section({
  title,
  sub,
  children,
}: {
  title: string
  sub: string
  children: React.ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <p className="m-0 text-muted-foreground text-sm">{sub}</p>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

/** The three sections of the plan form: the year, the cycle, the advance reminders. */
export function PlanFormSections({
  s,
  readOnly,
}: {
  s: PlanFormState
  readOnly: boolean
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.periods' })
  const { form, set } = s
  const year = Number(form.fiscal_year)
  const fixed = readOnly || s.active

  return (
    <fieldset
      disabled={readOnly}
      className="m-0 min-w-0 space-y-4 border-0 p-0"
    >
      <Section title={k('form.s1')} sub={k('form.s1Sub')}>
        <FormGrid>
          <Field label={k('form.name')} htmlFor="plan-name" full>
            <Input
              id="plan-name"
              value={form.name}
              maxLength={160}
              placeholder={k('form.namePlaceholder')}
              onChange={(e) => set({ name: e.target.value })}
            />
          </Field>
          <Field label={k('form.year')} htmlFor="plan-year">
            <SimpleSelect
              id="plan-year"
              value={String(form.fiscal_year)}
              onChange={(v) => set({ fiscal_year: Number(v) })}
              options={[year - 1, year, year + 1].map((y) => ({
                value: String(y),
                label: String(y),
              }))}
            />
          </Field>
          <Field label={k('form.annual')} htmlFor="plan-annual">
            <Input
              id="plan-annual"
              type="date"
              value={form.annual_deadline}
              onChange={(e) => set({ annual_deadline: e.target.value })}
            />
            <small className="text-muted-foreground">
              {k('form.annualHint')}
            </small>
          </Field>
        </FormGrid>
      </Section>

      <Section title={k('form.s2')} sub={k('form.s2Sub')}>
        <FormGrid>
          <Pills
            label={k('form.cycle')}
            value={form.frequency}
            disabled={fixed}
            hint={s.active ? k('form.lockedCycle') : undefined}
            onChange={(frequency) => set({ frequency })}
            options={PLAN_FREQUENCIES.map((f) => ({
              value: f,
              label: `${k(`cycle.${f}`)} · ${k(`cycleNote.${f}`)}`,
            }))}
          />
          {form.frequency !== 'YEARLY' && (
            <Field label={k('form.dueDay')} htmlFor="plan-due-day">
              <SimpleSelect
                id="plan-due-day"
                value={String(form.due_day)}
                onChange={(v) => set({ due_day: Number(v) })}
                options={DUE_DAYS.map((d) => ({
                  value: String(d),
                  label: String(d),
                }))}
              />
            </Field>
          )}
          <Field label={k('form.grace')} htmlFor="plan-grace">
            <Input
              id="plan-grace"
              inputMode="numeric"
              value={form.grace_days}
              onChange={(e) =>
                set({
                  grace_days: e.target.value.replace(/\D/g, '').slice(0, 2),
                })
              }
            />
            <small className="text-muted-foreground">
              {k('form.graceHint')}
            </small>
          </Field>
          <Pills
            label={k('form.sectors')}
            value={form.sectors}
            disabled={readOnly}
            onChange={(v) => set({ sectors: toggle(form.sectors, v) })}
            options={SECTORS.map((v) => ({
              value: v,
              label: t(`modules.projects.sector.${v}`),
            }))}
          />
        </FormGrid>
      </Section>

      <Section title={k('form.s3')} sub={k('form.s3Sub')}>
        <Pills
          label={k('detail.reminders')}
          value={form.advance_days}
          disabled={readOnly}
          onChange={(v) => set({ advance_days: toggle(form.advance_days, v) })}
          options={ADVANCE_DAYS.map((d) => ({
            value: d,
            label: k('form.before', { n: d }),
          }))}
        />
      </Section>
    </fieldset>
  )
}
