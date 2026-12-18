import { Building2, ListChecks, Users } from 'lucide-react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import {
  Field,
  FormGrid,
  SimpleSelect,
} from '@/modules/common/components/field'
import { FormSection } from '@/modules/common/components/form-section'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { PillButton } from '@/modules/common/components/pills'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import type { AuditForm } from '../hooks/use-audit-form'
import { AUDIT_CATEGORIES, AUDIT_TYPES, type AuditType } from '../model/types'

const thisYear = new Date().getFullYear()

/** 1. ກວດໃຜ ແລະກວດແບບໃດ */
export function WhoSection({
  form,
  tried,
}: {
  form: AuditForm
  tried: boolean
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const id = useId()
  const { f, set } = form
  const bad = (key: string) => tried && form.problems.includes(key)
  return (
    <FormSection
      n={1}
      icon={Building2}
      title={k('form.who')}
      hint={k('form.whoHint')}
    >
      <FormGrid>
        <Field label={`${k('form.business')} *`} full>
          {form.editing ? (
            <p className="m-0 rounded-md border bg-muted/40 px-3 py-2 text-sm">
              {f.project_label}
            </p>
          ) : (
            <div
              className={cn(
                'space-y-2 rounded-md',
                bad('business') && 'ring-2 ring-destructive'
              )}
            >
              <SearchInput
                value={form.q}
                onChange={form.setQ}
                placeholder={k('form.businessSearch')}
              />
              <div className="max-h-48 overflow-y-auto rounded-md border">
                {form.projects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={p.id === f.project_id}
                    onClick={() => form.pickProject(p.id, p.name)}
                    className="block w-full border-b px-3 py-2 text-left text-sm last:border-b-0 hover:bg-muted aria-pressed:bg-primary/10"
                  >
                    <span className="font-medium">{p.name}</span>
                    <small className="block text-muted-foreground">
                      {p.code} · {p.company}
                      {p.province && ` · ${p.province}`}
                    </small>
                  </button>
                ))}
                {form.projects.length === 0 && (
                  <p className="m-0 px-3 py-2 text-muted-foreground text-sm">
                    {k('form.noBusiness')}
                  </p>
                )}
              </div>
            </div>
          )}
        </Field>
        <Field label={`${k('form.type')} *`} htmlFor={`${id}-type`}>
          <SimpleSelect
            id={`${id}-type`}
            value={f.type}
            onChange={(v) => set('type', v as AuditType)}
            placeholder={k('form.pick')}
            options={AUDIT_TYPES.map((v) => ({
              value: v,
              label: k(`type.${v}`),
            }))}
          />
          {bad('type') && (
            <small className="text-destructive">{k('form.problem.type')}</small>
          )}
        </Field>
        <Field label={k('form.year')} htmlFor={`${id}-year`}>
          <SimpleSelect
            id={`${id}-year`}
            value={String(f.year)}
            onChange={(v) => set('year', Number(v))}
            options={[thisYear - 1, thisYear, thisYear + 1].map((y) => ({
              value: String(y),
              label: String(y),
            }))}
          />
        </Field>
        <Field label={`${k('form.visitDate')} *`} htmlFor={`${id}-visit`}>
          <Input
            id={`${id}-visit`}
            type="date"
            value={f.visit_date}
            aria-invalid={
              bad('visitDate') || form.problems.includes('pastDate')
            }
            onChange={(e) => set('visit_date', e.target.value)}
          />
          {!form.editing && (
            <small className="text-muted-foreground">
              {k('form.visitHint')}
            </small>
          )}
          {form.problems.includes('pastDate') && (
            <small className="block text-destructive">
              {k('form.problem.pastDate')}
            </small>
          )}
        </Field>
        <Field label={k('form.dueDate')} htmlFor={`${id}-due`}>
          <Input
            id={`${id}-due`}
            type="date"
            value={f.due_date}
            onChange={(e) => set('due_date', e.target.value)}
          />
        </Field>
      </FormGrid>
    </FormSection>
  )
}

/** 2. ທີມກວດສອບ */
export function TeamSection({
  form,
  tried,
}: {
  form: AuditForm
  tried: boolean
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.form',
  })
  const id = useId()
  const { f } = form
  const others = form.auditors.filter((a) => a.id !== f.lead_id)
  return (
    <FormSection n={2} icon={Users} title={k('team')} hint={k('teamHint')}>
      <FormGrid>
        <Field label={`${k('lead')} *`} htmlFor={`${id}-lead`}>
          <SimpleSelect
            id={`${id}-lead`}
            value={f.lead_id}
            onChange={(v) => form.set('lead_id', v)}
            placeholder={k('pickLead')}
            options={form.auditors.map((a) => ({ value: a.id, label: a.name }))}
          />
          {tried && form.problems.includes('lead') && (
            <small className="text-destructive">{k('problem.lead')}</small>
          )}
        </Field>
        <fieldset className="m-0 space-y-2 border-0 p-0 sm:col-span-2">
          <legend className="mb-2 p-0 font-bold text-sm">{k('members')}</legend>
          <div className="flex flex-wrap gap-1.5">
            {others.map((a) => (
              <PillButton
                key={a.id}
                pressed={f.member_ids.includes(a.id)}
                onClick={() => form.toggleMember(a.id)}
              >
                {a.name}
              </PillButton>
            ))}
          </div>
        </fieldset>
      </FormGrid>
    </FormSection>
  )
}

/** 3. ຂອບເຂດເກນ + note + the visit e-mail */
export function ScopeSection({
  form,
  tried,
}: {
  form: AuditForm
  tried: boolean
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const id = useId()
  const { f } = form
  return (
    <FormSection
      n={3}
      icon={ListChecks}
      title={k('form.scope')}
      hint={k('form.scopeHint')}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {AUDIT_CATEGORIES.map((c) => (
            <PillButton
              key={c}
              pressed={f.categories.includes(c)}
              onClick={() => form.toggleCategory(c)}
            >
              {k(`category.${c}`)}
            </PillButton>
          ))}
        </div>
        {tried && form.problems.includes('scope') && (
          <small className="text-destructive">{k('form.problem.scope')}</small>
        )}
        <Field label={k('form.note')} htmlFor={`${id}-note`} full>
          <Textarea
            id={`${id}-note`}
            value={f.note}
            maxLength={1000}
            onChange={(e) => form.set('note', e.target.value)}
          />
        </Field>
        <label className="flex items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-sm">
          <span>{k('form.notify')}</span>
          <input
            type="checkbox"
            className="size-4"
            checked={f.notify_business}
            onChange={(e) => form.set('notify_business', e.target.checked)}
          />
        </label>
      </div>
    </FormSection>
  )
}
