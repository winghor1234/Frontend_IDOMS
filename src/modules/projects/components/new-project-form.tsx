import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ApiError } from '@/core/api/api-error'
import { errorText } from '@/modules/common/api/errors'
import {
  Field,
  FormGrid,
  SimpleSelect,
} from '@/modules/common/components/field'
import type { DuplicateHit } from '@/modules/companies/model/types'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import { useCreateProject } from '../api/queries'
import {
  CAPACITY_UNITS,
  type CapacityUnit,
  SECTORS,
  type Sector,
} from '../model/types'
import { Actions, num } from './sections/shared'

/**
 * Step 3 of registration, "1. ຂໍ້ມູນພື້ນຖານ": a new company + project, or a new project of
 * `link` (an existing company). Saving opens the profile hub.
 */
export function NewProjectForm({
  link,
  initialName,
  initialTin,
  onTinTaken,
}: {
  link: DuplicateHit | null
  initialName: string
  initialTin: string
  /** The TIN was registered meanwhile — go back to the duplicate check. */
  onTinTaken: (name: string, tin: string) => void
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const create = useCreateProject()
  const [name, setName] = useState(initialName)
  const [nameEn, setNameEn] = useState('')
  const [tin, setTin] = useState(initialTin)
  const [sector, setSector] = useState<Sector>('ENERGY')
  const [capacity, setCapacity] = useState('')
  const [unit, setUnit] = useState<CapacityUnit>('MW')
  const [error, setError] = useState<string>()
  const { t: f } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.form',
  })

  async function save() {
    if (!link && (!name.trim() || !tin.trim()))
      return setError(t('modules.projects.register.nameTinRequired'))
    setError(undefined)
    const project = {
      sector,
      capacity_value: num(capacity),
      capacity_unit: unit,
    }
    try {
      const created = await create.mutateAsync(
        link
          ? { company_id: link.id, ...project }
          : {
              company: {
                name: name.trim(),
                tin: tin.trim(),
                ...(nameEn.trim() ? { name_en: nameEn.trim() } : {}),
              },
              ...project,
            }
      )
      navigate({
        to: '/projects/$projectId',
        params: { projectId: created.id },
      })
    } catch (e) {
      if (e instanceof ApiError && e.code === 'duplicate_tin')
        onTinTaken(name, tin)
      else setError(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          1. {t('modules.projects.sections.basic.title')}
        </CardTitle>
        {link && (
          <p className="m-0 text-muted-foreground text-sm">
            {t('modules.projects.register.linkTitle', { name: link.name })}
          </p>
        )}
      </CardHeader>
      <CardContent>
        <FormGrid>
          {!link && (
            <>
              <Field label={f('nameLo')} full htmlFor="n-name">
                <Input
                  id="n-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field label={f('nameEn')} full htmlFor="n-name-en">
                <Input
                  id="n-name-en"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                />
              </Field>
              <Field label={f('tin')} htmlFor="n-tin">
                <Input
                  id="n-tin"
                  value={tin}
                  onChange={(e) => setTin(e.target.value)}
                />
              </Field>
            </>
          )}
          <Field label={f('sector')} htmlFor="n-sector">
            <SimpleSelect
              id="n-sector"
              value={sector}
              onChange={setSector}
              options={SECTORS.map((s) => ({
                value: s,
                label: t(`modules.projects.sector.${s}`),
              }))}
            />
          </Field>
          <Field label={f('capacity')} htmlFor="n-cap">
            <Input
              id="n-cap"
              type="number"
              min={0}
              step="any"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
            />
          </Field>
          <Field label={f('unit')} htmlFor="n-unit">
            <SimpleSelect
              id="n-unit"
              value={unit}
              onChange={setUnit}
              options={CAPACITY_UNITS.map((u) => ({
                value: u,
                label: t(`modules.projects.unit.${u}`),
              }))}
            />
          </Field>
        </FormGrid>
        <Actions busy={create.isPending} onSave={save} error={error} />
      </CardContent>
    </Card>
  )
}
