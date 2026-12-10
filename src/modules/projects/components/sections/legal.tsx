import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Field } from '@/modules/common/components/field'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import { usePutLicenses, useUpdateProject } from '../../api/queries'
import type { LicensePayload, ProjectDetail } from '../../model/types'
import {
  nul,
  req,
  SectionForm,
  type SectionProps,
  useSectionSave,
} from './shared'

const EDITED = ['CA_MOU', 'ECC', 'BUSINESS_LICENSE']

/** The license kinds this form does not edit (EIA, IEE, OTHER) — kept as they are. */
const keptLicenses = (p: ProjectDetail): LicensePayload[] =>
  p.licenses
    .filter((l) => !EDITED.includes(l.type))
    .map((l) => ({
      type: l.type as LicensePayload['type'],
      number: l.number,
      issued_date: l.issued_date,
      expiry_date: l.expiry_date,
    }))

/** A CA/MOU or ECC row, only when a number was typed. */
const optional = (
  type: 'CA_MOU' | 'ECC',
  number: string,
  date: string
): LicensePayload[] =>
  number.trim()
    ? [
        {
          type,
          number: number.trim(),
          issued_date: date || null,
          expiry_date: null,
        },
      ]
    : []

/** 4. ນິຕິກຳ ແລະສັນຍາ — CA/MOU, ECC, the business license period, special conditions. */
export function LegalSection({ project, formId, onSaved }: SectionProps) {
  const { t: f } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.form',
  })
  const find = (type: string) => project.licenses.find((l) => l.type === type)
  const ca = find('CA_MOU')
  const ecc = find('ECC')
  const lic = find('BUSINESS_LICENSE')
  const [v, setV] = useState({
    caNo: ca?.number ?? '',
    caDate: ca?.issued_date ?? '',
    eccNo: ecc?.number ?? '',
    eccDate: ecc?.issued_date ?? '',
    licNo: lic?.number ?? '',
    licStart: lic?.issued_date ?? '',
    licEnd: lic?.expiry_date ?? '',
    conditions: project.special_conditions ?? '',
  })
  const licenses = usePutLicenses(project.id)
  const update = useUpdateProject(project.id)
  const { error, fail, run } = useSectionSave(onSaved)
  const set =
    (k: keyof typeof v) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setV({ ...v, [k]: e.target.value })
  const badOrder = Boolean(v.licStart && v.licEnd && v.licEnd <= v.licStart)

  function save() {
    if (!v.licNo.trim() || !v.licStart || !v.licEnd)
      return fail(f('licRequired'))
    if (badOrder) return fail(f('licOrder'))
    const rows: LicensePayload[] = [
      {
        type: 'BUSINESS_LICENSE',
        number: v.licNo.trim(),
        issued_date: v.licStart,
        expiry_date: v.licEnd,
      },
      ...optional('CA_MOU', v.caNo, v.caDate),
      ...optional('ECC', v.eccNo, v.eccDate),
      ...keptLicenses(project),
    ]
    return run(async () => {
      await licenses.mutateAsync(rows)
      if ((project.special_conditions ?? '') !== v.conditions)
        await update.mutateAsync({ special_conditions: nul(v.conditions) })
    })
  }

  const date = (id: string, k: keyof typeof v) => (
    <Input id={id} type="date" value={v[k]} onChange={set(k)} />
  )

  return (
    <SectionForm id={formId} onSubmit={save} error={error}>
      <Field label={req(f('caNo'))} htmlFor="g-ca">
        <Input id="g-ca" value={v.caNo} onChange={set('caNo')} />
      </Field>
      <Field label={f('caDate')} htmlFor="g-ca-d">
        {date('g-ca-d', 'caDate')}
      </Field>
      <Field label={req(f('eccNo'))} htmlFor="g-ecc">
        <Input id="g-ecc" value={v.eccNo} onChange={set('eccNo')} />
      </Field>
      <Field label={f('eccDate')} htmlFor="g-ecc-d">
        {date('g-ecc-d', 'eccDate')}
      </Field>
      <Field label={req(f('licNo'))} full htmlFor="g-lic">
        <Input id="g-lic" value={v.licNo} onChange={set('licNo')} />
      </Field>
      <Field label={req(f('licStart'))} htmlFor="g-lic-s">
        {date('g-lic-s', 'licStart')}
      </Field>
      <Field label={req(f('licEnd'))} htmlFor="g-lic-e">
        {date('g-lic-e', 'licEnd')}
        {badOrder && (
          <p className="m-0 text-red-600 text-xs">{f('licOrder')}</p>
        )}
      </Field>
      <Field label={f('conditions')} full htmlFor="g-cond">
        <Textarea
          id="g-cond"
          rows={3}
          value={v.conditions}
          onChange={set('conditions')}
        />
      </Field>
    </SectionForm>
  )
}
