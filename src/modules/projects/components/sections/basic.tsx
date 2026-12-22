import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BranchPicker } from '@/modules/branches/components/branch-picker'
import { Field, SimpleSelect } from '@/modules/common/components/field'
import { useCompanyWrite } from '@/modules/companies/api/queries'
import { Input } from '@/shared/components/ui/input'
import { useUpdateProject } from '../../api/queries'
import {
  CAPACITY_UNITS,
  type CapacityUnit,
  SECTORS,
  type Sector,
} from '../../model/types'
import {
  nul,
  num,
  req,
  SectionForm,
  type SectionProps,
  useSectionSave,
} from './shared'

/** 1. ຂໍ້ມູນພື້ນຖານ — company (name, TIN, branch) + project (name, sector, capacity). */
export function BasicSection({ project, formId, onSaved }: SectionProps) {
  const { t } = useTranslation()
  const { t: f } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.form',
  })
  const c = project.company
  const [v, setV] = useState({
    name: c.name,
    name_en: c.name_en ?? '',
    tin: c.tin,
    branch: c.branch?.id ?? '',
    projectName: project.name,
    sector: project.sector as Sector,
    capacity: project.capacity_value ?? '',
    unit: (project.capacity_unit ?? '') as CapacityUnit | '',
  })
  const company = useCompanyWrite(project.id)
  const update = useUpdateProject(project.id)
  const { error, fail, run } = useSectionSave(onSaved)
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setV({ ...v, [k]: e.target.value })

  function save() {
    if (!v.name.trim() || !v.tin.trim()) return fail(f('nameTinRequired'))
    return run(async () => {
      await company.mutateAsync({
        kind: 'company',
        companyId: c.id,
        body: {
          name: v.name.trim(),
          tin: v.tin.trim(),
          name_en: nul(v.name_en),
          branch_id: v.branch || null,
        },
      })
      await update.mutateAsync({
        name: v.projectName.trim() || v.name.trim(),
        sector: v.sector,
        capacity_value: num(v.capacity),
        capacity_unit: v.unit || null,
      })
    })
  }

  return (
    <SectionForm id={formId} onSubmit={save} error={error}>
      <Field label={req(f('nameLo'))} full htmlFor="b-name">
        <Input id="b-name" value={v.name} onChange={set('name')} />
      </Field>
      <Field label={f('nameEn')} full htmlFor="b-name-en">
        <Input id="b-name-en" value={v.name_en} onChange={set('name_en')} />
      </Field>
      <Field label={req(f('tin'))} htmlFor="b-tin">
        <Input id="b-tin" value={v.tin} onChange={set('tin')} />
      </Field>
      <Field label={req(f('sector'))} htmlFor="b-sector">
        <SimpleSelect
          id="b-sector"
          value={v.sector}
          onChange={(sector) => setV({ ...v, sector })}
          options={SECTORS.map((s) => ({
            value: s,
            label: t(`modules.projects.sector.${s}`),
          }))}
        />
      </Field>
      <Field label={f('projectName')} full htmlFor="b-project">
        <Input
          id="b-project"
          value={v.projectName}
          onChange={set('projectName')}
        />
      </Field>
      <Field label={f('capacity')} htmlFor="b-cap">
        <Input
          id="b-cap"
          type="number"
          min={0}
          step="any"
          value={v.capacity}
          onChange={set('capacity')}
        />
      </Field>
      <Field label={f('unit')} htmlFor="b-unit">
        <SimpleSelect
          id="b-unit"
          value={v.unit}
          onChange={(unit) => setV({ ...v, unit })}
          options={CAPACITY_UNITS.map((u) => ({
            value: u,
            label: t(`modules.projects.unit.${u}`),
          }))}
        />
      </Field>
      <Field label={f('branch')} full htmlFor="b-branch">
        <BranchPicker
          id="b-branch"
          value={v.branch}
          current={c.branch}
          mine
          onChange={(branch) => setV({ ...v, branch })}
        />
      </Field>
    </SectionForm>
  )
}
