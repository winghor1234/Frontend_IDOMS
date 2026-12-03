import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '@/modules/common/api/errors'
import {
  Field,
  FormGrid,
  SimpleSelect,
} from '@/modules/common/components/field'
import { useCompanyWrite } from '@/modules/companies/api/queries'
import { Input } from '@/shared/components/ui/input'
import { useUpdateProject } from '../../api/queries'
import {
  CAPACITY_UNITS,
  type CapacityUnit,
  SECTORS,
  type Sector,
} from '../../model/types'
import { Actions, nul, num, type SectionProps } from './shared'

export function BasicSection({ project, onDone }: SectionProps) {
  const { t } = useTranslation()
  const c = project.company
  const [f, setF] = useState({
    name: c.name,
    name_en: c.name_en ?? '',
    tin: c.tin,
    projectName: project.name,
    sector: project.sector as Sector,
    capacity: project.capacity_value ?? '',
    unit: (project.capacity_unit ?? '') as CapacityUnit | '',
  })
  const [error, setError] = useState<string>()
  const company = useCompanyWrite(project.id)
  const update = useUpdateProject(project.id)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [k]: e.target.value })

  async function save() {
    if (!f.name.trim() || !f.tin.trim())
      return setError(t('modules.projects.register.nameTinRequired'))
    setError(undefined)
    try {
      if (
        f.name !== c.name ||
        f.tin !== c.tin ||
        f.name_en !== (c.name_en ?? '')
      ) {
        await company.mutateAsync({
          kind: 'company',
          companyId: c.id,
          body: {
            name: f.name.trim(),
            tin: f.tin.trim(),
            name_en: nul(f.name_en),
          },
        })
      }
      await update.mutateAsync({
        name: f.projectName.trim() || f.name.trim(),
        sector: f.sector,
        capacity_value: num(f.capacity),
        capacity_unit: f.unit || null,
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
        <Field label={t('modules.projects.form.nameLo')} full htmlFor="b-name">
          <Input id="b-name" value={f.name} onChange={set('name')} />
        </Field>
        <Field
          label={t('modules.projects.form.nameEn')}
          full
          htmlFor="b-name-en"
        >
          <Input id="b-name-en" value={f.name_en} onChange={set('name_en')} />
        </Field>
        <Field label={t('modules.projects.form.tin')} htmlFor="b-tin">
          <Input id="b-tin" value={f.tin} onChange={set('tin')} />
        </Field>
        <Field label={t('modules.projects.form.sector')} htmlFor="b-sector">
          <SimpleSelect
            id="b-sector"
            value={f.sector}
            onChange={(v) => setF({ ...f, sector: v })}
            options={SECTORS.map((s) => ({
              value: s,
              label: t(`modules.projects.sector.${s}`),
            }))}
          />
        </Field>
        <Field
          label={t('modules.projects.form.projectName')}
          full
          htmlFor="b-project"
        >
          <Input
            id="b-project"
            value={f.projectName}
            onChange={set('projectName')}
          />
        </Field>
        <Field label={t('modules.projects.form.capacity')} htmlFor="b-cap">
          <Input
            id="b-cap"
            type="number"
            min={0}
            step="any"
            value={f.capacity}
            onChange={set('capacity')}
          />
        </Field>
        <Field label={t('modules.projects.form.unit')} htmlFor="b-unit">
          <SimpleSelect
            id="b-unit"
            value={f.unit}
            onChange={(v) => setF({ ...f, unit: v })}
            options={CAPACITY_UNITS.map((u) => ({
              value: u,
              label: t(`modules.projects.unit.${u}`),
            }))}
          />
        </Field>
      </FormGrid>
      <Actions
        busy={company.isPending || update.isPending}
        onSave={save}
        error={error}
      />
    </>
  )
}
