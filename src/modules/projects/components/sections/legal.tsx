import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '@/modules/common/api/errors'
import { Field, FormGrid } from '@/modules/common/components/field'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import { usePutLicenses, useUpdateProject } from '../../api/queries'
import type { LicensePayload } from '../../model/types'
import { Actions, nul, type SectionProps } from './shared'

export function LegalSection({ project, onDone }: SectionProps) {
  const { t } = useTranslation()
  const find = (type: string) => project.licenses.find((l) => l.type === type)
  const ca = find('CA_MOU')
  const ecc = find('ECC')
  const lic = find('BUSINESS_LICENSE')
  const [f, setF] = useState({
    caNo: ca?.number ?? '',
    caDate: ca?.issued_date ?? '',
    eccNo: ecc?.number ?? '',
    eccDate: ecc?.issued_date ?? '',
    licNo: lic?.number ?? '',
    licStart: lic?.issued_date ?? '',
    licEnd: lic?.expiry_date ?? '',
    conditions: project.special_conditions ?? '',
  })
  const [error, setError] = useState<string>()
  const licenses = usePutLicenses(project.id)
  const update = useUpdateProject(project.id)
  const set =
    (k: keyof typeof f) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setF({ ...f, [k]: e.target.value })

  async function save() {
    if (!f.licNo.trim() || !f.licStart || !f.licEnd)
      return setError(t('modules.projects.form.licRequired'))
    setError(undefined)
    // Keep the license kinds this form does not edit (EIA, IEE, OTHER).
    const kept: LicensePayload[] = project.licenses
      .filter((l) => !['CA_MOU', 'ECC', 'BUSINESS_LICENSE'].includes(l.type))
      .map((l) => ({
        type: l.type as LicensePayload['type'],
        number: l.number,
        issued_date: l.issued_date,
        expiry_date: l.expiry_date,
      }))
    const rows: LicensePayload[] = [
      {
        type: 'BUSINESS_LICENSE',
        number: f.licNo.trim(),
        issued_date: f.licStart,
        expiry_date: f.licEnd,
      },
      ...(f.caNo.trim()
        ? [
            {
              type: 'CA_MOU' as const,
              number: f.caNo.trim(),
              issued_date: f.caDate || null,
              expiry_date: null,
            },
          ]
        : []),
      ...(f.eccNo.trim()
        ? [
            {
              type: 'ECC' as const,
              number: f.eccNo.trim(),
              issued_date: f.eccDate || null,
              expiry_date: null,
            },
          ]
        : []),
      ...kept,
    ]
    try {
      await licenses.mutateAsync(rows)
      if ((project.special_conditions ?? '') !== f.conditions) {
        await update.mutateAsync({ special_conditions: nul(f.conditions) })
      }
      toast.success(t('modules.common.saved'))
      onDone()
    } catch (e) {
      setError(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <>
      <FormGrid>
        <Field label={t('modules.projects.form.caNo')} htmlFor="g-ca">
          <Input id="g-ca" value={f.caNo} onChange={set('caNo')} />
        </Field>
        <Field label={t('modules.projects.form.caDate')} htmlFor="g-ca-d">
          <Input
            id="g-ca-d"
            type="date"
            value={f.caDate}
            onChange={set('caDate')}
          />
        </Field>
        <Field label={t('modules.projects.form.eccNo')} htmlFor="g-ecc">
          <Input id="g-ecc" value={f.eccNo} onChange={set('eccNo')} />
        </Field>
        <Field label={t('modules.projects.form.eccDate')} htmlFor="g-ecc-d">
          <Input
            id="g-ecc-d"
            type="date"
            value={f.eccDate}
            onChange={set('eccDate')}
          />
        </Field>
        <Field label={t('modules.projects.form.licNo')} full htmlFor="g-lic">
          <Input id="g-lic" value={f.licNo} onChange={set('licNo')} />
        </Field>
        <Field label={t('modules.projects.form.licStart')} htmlFor="g-lic-s">
          <Input
            id="g-lic-s"
            type="date"
            value={f.licStart}
            onChange={set('licStart')}
          />
        </Field>
        <Field label={t('modules.projects.form.licEnd')} htmlFor="g-lic-e">
          <Input
            id="g-lic-e"
            type="date"
            value={f.licEnd}
            onChange={set('licEnd')}
          />
        </Field>
        <Field
          label={t('modules.projects.form.conditions')}
          full
          htmlFor="g-cond"
        >
          <Textarea
            id="g-cond"
            rows={3}
            value={f.conditions}
            onChange={set('conditions')}
          />
        </Field>
      </FormGrid>
      <Actions
        busy={licenses.isPending || update.isPending}
        onSave={save}
        error={error}
      />
    </>
  )
}
