import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '@/modules/common/api/errors'
import { Field, FormGrid } from '@/modules/common/components/field'
import { useCompanyWrite } from '@/modules/companies/api/queries'
import { Input } from '@/shared/components/ui/input'
import { Actions, nul, type SectionProps } from './shared'

export function ContactSection({ project, onDone }: SectionProps) {
  const { t } = useTranslation()
  const pc = project.company.primary_contact
  const [f, setF] = useState({
    full_name: pc?.full_name ?? '',
    position: pc?.position ?? '',
    phone: pc?.phone ?? '',
    whatsapp: pc?.whatsapp ?? '',
    email: pc?.email ?? '',
  })
  const [error, setError] = useState<string>()
  const write = useCompanyWrite(project.id)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [k]: e.target.value })

  async function save() {
    if (!f.full_name.trim() || !f.phone.trim())
      return setError(t('modules.projects.form.phoneRequired'))
    setError(undefined)
    try {
      await write.mutateAsync({
        kind: 'contact',
        companyId: project.company.id,
        body: {
          full_name: f.full_name.trim(),
          position: nul(f.position),
          phone: f.phone.trim(),
          whatsapp: nul(f.whatsapp),
          email: nul(f.email),
        },
      })
      toast.success(t('modules.common.saved'))
      onDone()
    } catch (e) {
      setError(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <>
      <FormGrid>
        <Field label={t('modules.projects.form.contactName')} htmlFor="c-name">
          <Input id="c-name" value={f.full_name} onChange={set('full_name')} />
        </Field>
        <Field label={t('modules.projects.form.position')} htmlFor="c-pos">
          <Input id="c-pos" value={f.position} onChange={set('position')} />
        </Field>
        <Field label={t('modules.projects.form.phone')} htmlFor="c-phone">
          <Input
            id="c-phone"
            type="tel"
            value={f.phone}
            onChange={set('phone')}
          />
        </Field>
        <Field label={t('modules.projects.form.whatsapp')} htmlFor="c-wa">
          <Input
            id="c-wa"
            type="tel"
            value={f.whatsapp}
            onChange={set('whatsapp')}
          />
        </Field>
        <Field label={t('modules.projects.form.email')} full htmlFor="c-email">
          <Input
            id="c-email"
            type="email"
            value={f.email}
            onChange={set('email')}
          />
        </Field>
      </FormGrid>
      <Actions busy={write.isPending} onSave={save} error={error} />
    </>
  )
}
