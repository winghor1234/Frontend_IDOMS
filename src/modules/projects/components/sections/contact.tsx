import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Field } from '@/modules/common/components/field'
import { useCompanyWrite } from '@/modules/companies/api/queries'
import { Input } from '@/shared/components/ui/input'
import {
  nul,
  req,
  SectionForm,
  type SectionProps,
  useSectionSave,
} from './shared'

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

/** 3. ຜູ້ຕິດຕໍ່ຫຼັກ — who receives the SMS / Email reminders. */
export function ContactSection({ project, formId, onSaved }: SectionProps) {
  const { t: f } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.form',
  })
  const pc = project.company.primary_contact
  const [v, setV] = useState({
    full_name: pc?.full_name ?? '',
    position: pc?.position ?? '',
    phone: pc?.phone ?? '',
    whatsapp: pc?.whatsapp ?? '',
    email: pc?.email ?? '',
  })
  const write = useCompanyWrite(project.id)
  const { error, fail, run } = useSectionSave(onSaved)
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setV({ ...v, [k]: e.target.value })
  const badEmail = Boolean(v.email.trim()) && !EMAIL.test(v.email.trim())

  function save() {
    if (!v.full_name.trim() || !v.phone.trim()) return fail(f('phoneRequired'))
    if (badEmail) return fail(f('emailInvalid'))
    return run(() =>
      write.mutateAsync({
        kind: 'contact',
        companyId: project.company.id,
        body: {
          full_name: v.full_name.trim(),
          position: nul(v.position),
          phone: v.phone.trim(),
          whatsapp: nul(v.whatsapp),
          email: nul(v.email),
        },
      })
    )
  }

  return (
    <SectionForm id={formId} onSubmit={save} error={error}>
      <Field label={req(f('contactName'))} htmlFor="c-name">
        <Input id="c-name" value={v.full_name} onChange={set('full_name')} />
      </Field>
      <Field label={f('position')} htmlFor="c-pos">
        <Input id="c-pos" value={v.position} onChange={set('position')} />
      </Field>
      <Field label={req(f('phone'))} htmlFor="c-phone">
        <Input
          id="c-phone"
          type="tel"
          value={v.phone}
          onChange={set('phone')}
        />
      </Field>
      <Field label={f('whatsapp')} htmlFor="c-wa">
        <Input
          id="c-wa"
          type="tel"
          value={v.whatsapp}
          onChange={set('whatsapp')}
        />
      </Field>
      <Field label={req(f('email'))} full htmlFor="c-email">
        <Input
          id="c-email"
          type="email"
          aria-invalid={badEmail}
          value={v.email}
          onChange={set('email')}
        />
        {badEmail && (
          <p className="m-0 text-red-600 text-xs">{f('emailInvalid')}</p>
        )}
      </Field>
    </SectionForm>
  )
}
