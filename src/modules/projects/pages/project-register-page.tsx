import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ApiError } from '@/core/api/api-error'
import { PageHeader } from '@/shared/components/layout/page-header'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import { companiesApi } from '../api/client'
import { errorText, useCreateProject } from '../api/queries'
import { Field, FormGrid, SimpleSelect } from '../components/field'
import { Chip } from '../components/status-chip'
import { Stepper } from '../components/stepper'
import { type DuplicateHit, SECTORS, type Sector } from '../model/types'

type Stage =
  | { kind: 'search' }
  | { kind: 'hits'; hits: DuplicateHit[] }
  | { kind: 'create'; link: DuplicateHit | null }

/**
 * ຂັ້ນຕອນທີ 1 (PDF slide 3): search → duplicates? → link to the existing company (a new project
 * under it, BU-13) or create a new company → the profile hub (`/projects/$id`).
 */
export function ProjectRegisterPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [stage, setStage] = useState<Stage>({ kind: 'search' })
  const [name, setName] = useState('')
  const [tin, setTin] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [projectName, setProjectName] = useState('')
  const [sector, setSector] = useState<Sector>('ENERGY')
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
      setError(errorText(e, t('modules.projects.common.loadError')))
    } finally {
      setChecking(false)
    }
  }

  async function submit(link: DuplicateHit | null) {
    if (!link && (!name.trim() || !tin.trim()))
      return setError(t('modules.projects.register.nameTinRequired'))
    setError(undefined)
    try {
      const project = await create.mutateAsync(
        link
          ? {
              company_id: link.id,
              sector,
              name: projectName.trim() || undefined,
            }
          : {
              company: {
                name: name.trim(),
                tin: tin.trim(),
                ...(nameEn.trim() ? { name_en: nameEn.trim() } : {}),
              },
              sector,
              name: projectName.trim() || undefined,
            }
      )
      navigate({
        to: '/projects/$projectId',
        params: { projectId: project.id },
      })
    } catch (e) {
      // Same TIN registered meanwhile → re-run the check so the user can link instead.
      if (e instanceof ApiError && e.code === 'duplicate_tin') {
        setError(t('modules.projects.register.tinBlocks'))
        void check()
        return
      }
      setError(errorText(e, t('modules.projects.common.loadError')))
    }
  }

  const hasTinHit =
    stage.kind === 'hits' && stage.hits.some((h) => h.match === 'TIN')

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/projects">
          <ArrowLeft className="mr-2 h-4 w-4" />{' '}
          {t('modules.projects.common.back')}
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
                <Link to="/projects">
                  {t('modules.projects.common.cancel')}
                </Link>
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
                    {t('modules.projects.common.tin')}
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
                  <dt className="text-muted-foreground">
                    {t('modules.projects.register.projects')}
                  </dt>
                  <dd className="m-0">
                    {h.projects.map((p) => `${p.code} ${p.name}`).join(', ') ||
                      '—'}
                  </dd>
                </dl>
                <Button onClick={() => setStage({ kind: 'create', link: h })}>
                  {t('modules.projects.register.link')}
                </Button>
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
              {t('modules.projects.common.back')}
            </Button>
          </div>
        </div>
      )}

      {stage.kind === 'create' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {stage.link
                ? t('modules.projects.register.linkTitle', {
                    name: stage.link.name,
                  })
                : t('modules.projects.register.newTitle')}
            </CardTitle>
            {!stage.link && (
              <p className="m-0 text-muted-foreground text-sm">
                {t('modules.projects.register.noHits')}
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
                    label={t('modules.projects.register.nameEn')}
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
                label={t('modules.projects.register.sector')}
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
                label={t('modules.projects.register.projectName')}
                full
                htmlFor="n-project"
              >
                <Input
                  id="n-project"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                />
              </Field>
            </FormGrid>
            {error && <p className="mt-3 mb-0 text-red-600 text-sm">{error}</p>}
            <div className="mt-5 flex flex-wrap gap-2">
              <Button
                onClick={() => submit(stage.link)}
                disabled={create.isPending}
              >
                {create.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {t('modules.projects.register.create')}
              </Button>
              <Button
                variant="outline"
                onClick={() => setStage({ kind: 'search' })}
              >
                {t('modules.projects.common.back')}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
