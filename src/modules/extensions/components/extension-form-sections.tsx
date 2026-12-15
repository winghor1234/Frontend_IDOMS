import { CalendarClock, FileCheck2, FileText } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import {
  Field,
  FormGrid,
  SimpleSelect,
} from '@/modules/common/components/field'
import { FormSection } from '@/modules/common/components/form-section'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { dmy, kip } from '@/modules/common/model/constants'
import { EvidenceList } from '@/modules/obligations/components/evidence-list'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import type { ExtensionForm } from '../hooks/use-extension-form'
import { usesParts } from '../model/extension.rules'
import { EXTENSION_TYPES, INSTALLMENT_PARTS } from '../model/types'

/** 1. ພັນທະ ແລະປະເພດ — an open obligation with a balance, and what is asked. */
export function ObligationSection({ form }: { form: ExtensionForm }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.extensions',
  })
  const { values, set, items, picked } = form
  const options =
    picked && !items.some((o) => o.id === picked.id)
      ? [picked, ...items]
      : items
  return (
    <FormSection
      n={1}
      icon={FileText}
      title={k('form.s1')}
      hint={k('form.s1Sub')}
    >
      <div className="space-y-4">
        <Field label={k('form.obligation')} htmlFor="ext-obligation">
          <div className="space-y-2">
            <SearchInput
              value={form.search}
              onChange={form.setSearch}
              placeholder={k('form.searchObligation')}
            />
            <SimpleSelect
              id="ext-obligation"
              value={values.obligationId}
              onChange={form.pick}
              placeholder={
                options.length
                  ? k('form.pickObligation')
                  : k('form.noObligation')
              }
              options={options.map((o) => ({
                value: o.id,
                label: `${o.code} · ${o.company} · ${kip(o.balance)}`,
              }))}
            />
          </div>
        </Field>
        <fieldset className="m-0 grid gap-2 border-0 p-0 sm:grid-cols-3">
          <legend className="mb-1.5 font-semibold text-sm">
            {k('form.typeLabel')}
          </legend>
          {EXTENSION_TYPES.map((type) => (
            <label
              key={type}
              className={cn(
                'flex cursor-pointer flex-col rounded-lg border p-3 text-sm',
                values.type === type && 'border-primary bg-primary/5'
              )}
            >
              <span className="flex items-center gap-2 font-semibold">
                <input
                  type="radio"
                  name="ext-type"
                  checked={values.type === type}
                  onChange={() => set({ type })}
                />
                {k(`type.${type}`)}
              </span>
              <small className="text-muted-foreground">
                {k(`typeNote.${type}`)}
              </small>
            </label>
          ))}
        </fieldset>
      </div>
    </FormSection>
  )
}

/** 2. ກຳນົດໃໝ່ ແລະເຫດຜົນ — the new date must come after the current one. */
export function DateReasonSection({ form }: { form: ExtensionForm }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.extensions.form',
  })
  const { values, set, picked } = form
  const badDate = Boolean(values.newDue) && form.problems.includes('newDue')
  return (
    <FormSection n={2} icon={CalendarClock} title={k('s2')} hint={k('s2Sub')}>
      <FormGrid>
        <Field label={k('from')}>
          <Input
            value={picked ? dmy(picked.due_date) : '—'}
            readOnly
            disabled
          />
        </Field>
        <Field label={k('newDue')} htmlFor="ext-due">
          <Input
            id="ext-due"
            type="date"
            value={values.newDue}
            min={picked?.due_date}
            aria-invalid={badDate}
            onChange={(e) => set({ newDue: e.target.value })}
          />
          {badDate && (
            <small className="text-(--tone-bad)">{k('newDueBad')}</small>
          )}
        </Field>
        {usesParts(values.type) && (
          <Field label={k('parts')} htmlFor="ext-parts">
            <SimpleSelect
              id="ext-parts"
              value={String(values.parts)}
              onChange={(v) => set({ parts: Number(v) })}
              options={INSTALLMENT_PARTS.map((n) => ({
                value: String(n),
                label: k('partsN', { n }),
              }))}
            />
          </Field>
        )}
        <Field label={k('reason')} htmlFor="ext-reason" full>
          <Textarea
            id="ext-reason"
            rows={4}
            value={values.reason}
            placeholder={k('reasonHint')}
            onChange={(e) => set({ reason: e.target.value })}
          />
        </Field>
      </FormGrid>
    </FormSection>
  )
}

/** 3. ເອກະສານແນບ — the signed letter is needed to send (a draft may wait for it). */
export function LetterSection({ form }: { form: ExtensionForm }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.extensions.form',
  })
  return (
    <FormSection n={3} icon={FileCheck2} title={k('s3')} hint={k('s3Sub')}>
      <EvidenceList evidence={form.evidence} canAdd canRemove />
    </FormSection>
  )
}
