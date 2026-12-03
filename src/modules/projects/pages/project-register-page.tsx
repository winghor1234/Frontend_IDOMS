import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Eye, Loader2, Pencil } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ApiError } from '@/core/api/api-error'
import { errorText } from '@/modules/common/api/errors'
import {
  Field,
  FormGrid,
  SimpleSelect,
} from '@/modules/common/components/field'
import { Chip } from '@/modules/common/components/status-chip'
import { Stepper } from '@/modules/common/components/stepper'
import { companiesApi } from '@/modules/companies/api/client'
import type { DuplicateHit } from '@/modules/companies/model/types'
import { PageHeader } from '@/shared/components/layout/page-header'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import { useCreateProject } from '../api/queries'
import { ProjectStatusChip } from '../components/project-status-chip'
import { Actions, num } from '../components/sections/shared'
import {
  CAPACITY_UNITS,
  type CapacityUnit,
  type ProjectStatus,
  SECTORS,
  type Sector,
} from '../model/types'

type Stage =
  | { kind: 'search' }
  | { kind: 'hits'; hits: DuplicateHit[] }
  | { kind: 'create'; link: DuplicateHit | null }

/**
 * A duplicate hit's existing projects. A duplicate is NOT registered again: the operator opens
 * the existing project and edits it there (any status but CLOSED, which is read-only).
 * Only a company with no live project left (its drafts were deleted) offers a new project.
 */
function ExistingProjects({
  hit,
  onAddProject,
}: {
  hit: DuplicateHit
  onAddProject: () => void
}) {
  const { t } = useTranslation()
  if (hit.projects.length === 0) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-muted-foreground text-sm">
          {t('modules.projects.register.noProjects')}
        </span>
        <Button size="sm" onClick={onAddProject}>
          {t('modules.projects.register.link')}
        </Button>
      </div>
    )
  }
  return (
    <div className="space-y-2">
      <div className="text-muted-foreground text-sm">
        {t('modules.projects.register.projects')}
      </div>
      <ul className="m-0 list-none space-y-2 p-0">
        {hit.projects.map((p) => {
          const editable = EDITABLE_STATUSES.includes(p.status)
          return (
            <li
              key={p.id}
              className="flex flex-wrap items-center gap-2 rounded-md border bg-background px-3 py-2"
            >
              <span className="font-mono text-xs">{p.code}</span>
              <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
              <ProjectStatusChip status={p.status} />
              <Button
                asChild
                size="sm"
                variant={editable ? 'default' : 'outline'}
                title={
                  editable
                    ? undefined
                    : t('modules.projects.register.lockedHint')
                }
              >
                <Link to="/projects/$projectId" params={{ projectId: p.id }}>
                  {editable ? (
                    <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  ) : (
                    <Eye className="mr-1.5 h-3.5 w-3.5" />
                  )}
                  {editable
                    ? t('modules.projects.register.edit')
                    : t('modules.projects.register.view')}
                </Link>
              </Button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Mirrors the backend `EDITABLE` rule: only a CLOSED project is read-only. */
const EDITABLE_STATUSES: readonly ProjectStatus[] = [
  'DRAFT',
  'PENDING_REVIEW',
  'RETURNED',
  'ACTIVE',
  'SUSPENDED',
]

/**
 * ຂັ້ນຕອນທີ 1 (PDF slide 3): search → duplicates? → found: edit the existing project (no new
 * record) · not found: create a new company + project → the profile hub (`/projects/$id`).
 */
export function ProjectRegisterPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [stage, setStage] = useState<Stage>({ kind: 'search' })
  const [name, setName] = useState('')
  const [tin, setTin] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [sector, setSector] = useState<Sector>('ENERGY')
  const [capacity, setCapacity] = useState('')
  const [unit, setUnit] = useState<CapacityUnit>('MW')
  const [error, setError] = useState<string>()
  const [checking, setChecking] = useState(false)
  const create = useCreateProject()

  const steps = [
    t('modules.projects.steps.search'),
    t('modules.projects.steps.duplicates'),
    t('modules.projects.steps.profile'),
    t('modules.projects.steps.done'),
  ]
  const stepIndex = stage.kind === 'search' ? 0 : stage.kind === 'hits' ? 1 : 2

  async function check() {
    if (!name.trim() && !tin.trim())
      return setError(t('modules.projects.register.needOne'))
    setError(undefined)
    setChecking(true)
    try {
      const { items } = await companiesApi.duplicates({
        name: name.trim() || undefined,
        tin: tin.trim() || undefined,
      })
      setStage(
        items.length
          ? { kind: 'hits', hits: items }
          : { kind: 'create', link: null }
      )
    } catch (e) {
      setError(errorText(e, t('modules.common.loadError')))
    } finally {
      setChecking(false)
    }
  }

  async function submit(link: DuplicateHit | null) {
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
      // Same TIN registered meanwhile → re-run the check so the user can link instead.
      if (e instanceof ApiError && e.code === 'duplicate_tin') {
        setError(t('modules.projects.register.tinBlocks'))
        void check()
        return
      }
      setError(errorText(e, t('modules.common.loadError')))
    }
  }

  const hasTinHit =
    stage.kind === 'hits' && stage.hits.some((h) => h.match === 'TIN')

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/projects">
          <ArrowLeft className="mr-2 h-4 w-4" /> {t('modules.common.back')}
        </Link>
      </Button>
      <PageHeader
        title={t('modules.projects.register.title')}
        description={t('modules.projects.register.description')}
      />
      <Stepper steps={steps} current={stepIndex} />

      {stage.kind === 'search' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {t('modules.projects.register.searchTitle')}
            </CardTitle>
            <p className="m-0 text-muted-foreground text-sm">
              {t('modules.projects.register.searchHint')}
            </p>
          </CardHeader>
          <CardContent>
            <FormGrid>
              <Field
                label={t('modules.projects.register.name')}
                htmlFor="r-name"
              >
                <Input
                  id="r-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && check()}
                />
              </Field>
              <Field label={t('modules.projects.register.tin')} htmlFor="r-tin">
                <Input
                  id="r-tin"
                  value={tin}
                  onChange={(e) => setTin(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && check()}
                />
              </Field>
            </FormGrid>
            {error && <p className="mt-3 mb-0 text-red-600 text-sm">{error}</p>}
            <div className="mt-5 flex flex-wrap gap-2">
              <Button onClick={check} disabled={checking}>
                {checking && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t('modules.projects.register.check')}
              </Button>
              <Button asChild variant="outline">
                <Link to="/projects">{t('modules.common.cancel')}</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {stage.kind === 'hits' && (
        <div className="space-y-3">
          <h2 className="m-0 font-semibold text-base">
            {t('modules.projects.register.found', { count: stage.hits.length })}
          </h2>
          <p className="m-0 text-muted-foreground text-sm">
            {t('modules.projects.register.duplicateHint')}
          </p>
          {stage.hits.map((h) => (
            <Card
              key={h.id}
              className="border-amber-400 bg-amber-50/60 dark:bg-amber-950/30"
            >
              <CardContent className="space-y-3 pt-6">
                <div className="flex flex-wrap items-center gap-2">
                  <b>{h.name}</b>
                  <Chip tone={h.match === 'TIN' ? 'bad' : 'warn'}>
                    {h.match === 'TIN'
                      ? t('modules.projects.register.matchTin')
                      : t('modules.projects.register.matchName')}
                  </Chip>
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                  <dt className="text-muted-foreground">
                    {t('modules.common.tin')}
                  </dt>
                  <dd className="m-0">{h.tin}</dd>
                  <dt className="text-muted-foreground">
                    {t('modules.projects.register.contact')}
                  </dt>
                  <dd className="m-0">
                    {h.primary_contact
                      ? `${h.primary_contact.full_name} · ${h.primary_contact.phone ?? ''}`
                      : '—'}
                  </dd>
                </dl>
                <ExistingProjects
                  hit={h}
                  onAddProject={() => setStage({ kind: 'create', link: h })}
                />
              </CardContent>
            </Card>
          ))}
          {hasTinHit && (
            <p className="m-0 text-red-600 text-sm">
              {t('modules.projects.register.tinBlocks')}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={hasTinHit}
              onClick={() => setStage({ kind: 'create', link: null })}
            >
              {t('modules.projects.register.notSame')}
            </Button>
            <Button
              variant="outline"
              onClick={() => setStage({ kind: 'search' })}
            >
              {t('modules.common.back')}
            </Button>
          </div>
        </div>
      )}

      {stage.kind === 'create' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              1. {t('modules.projects.sections.basic.title')}
            </CardTitle>
            {stage.link && (
              <p className="m-0 text-muted-foreground text-sm">
                {t('modules.projects.register.linkTitle', {
                  name: stage.link.name,
                })}
              </p>
            )}
          </CardHeader>
          <CardContent>
            <FormGrid>
              {!stage.link && (
                <>
                  <Field
                    label={t('modules.projects.form.nameLo')}
                    full
                    htmlFor="n-name"
                  >
                    <Input
                      id="n-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </Field>
                  <Field
                    label={t('modules.projects.form.nameEn')}
                    full
                    htmlFor="n-name-en"
                  >
                    <Input
                      id="n-name-en"
                      value={nameEn}
                      onChange={(e) => setNameEn(e.target.value)}
                    />
                  </Field>
                  <Field label={t('modules.projects.form.tin')} htmlFor="n-tin">
                    <Input
                      id="n-tin"
                      value={tin}
                      onChange={(e) => setTin(e.target.value)}
                    />
                  </Field>
                </>
              )}
              <Field
                label={t('modules.projects.form.sector')}
                htmlFor="n-sector"
              >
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
              <Field
                label={t('modules.projects.form.capacity')}
                htmlFor="n-cap"
              >
                <Input
                  id="n-cap"
                  type="number"
                  min={0}
                  step="any"
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                />
              </Field>
              <Field label={t('modules.projects.form.unit')} htmlFor="n-unit">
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
            <Actions
              busy={create.isPending}
              onSave={() => submit(stage.link)}
              error={error}
            />
          </CardContent>
        </Card>
      )}
    </div>
  )
}
