import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { ArrowLeft, Check, Loader2, Lock, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { ApiError } from '@/core/api/api-error'
import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { Chip } from '@/modules/common/components/status-chip'
import { Stepper } from '@/modules/common/components/stepper'
import { dmy } from '@/modules/common/model/constants'
import { ConfirmDialog } from '@/shared/components/feedback/confirm-dialog'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Progress } from '@/shared/components/ui/progress'
import { projectsApi } from '../api/client'
import { useProjectQuery, useSubmitProject } from '../api/queries'
import { AutoGenerateCard } from '../components/auto-generate-card'
import { ProjectStatusChip } from '../components/project-status-chip'
import { SectionRow } from '../components/section-row'
import {
  BasicSection,
  ContactSection,
  DocumentsSection,
  LegalSection,
  LocationSection,
  ObligationSection,
  PriceSection,
} from '../components/sections/index'
import {
  type ProjectDetail,
  REQUIRED_SECTIONS,
  SECTION_KEYS,
  type SectionKey,
  SUBMITTABLE,
} from '../model/types'

/** The form of one registration section (shown inline in place of the hub). */
function SectionForm({
  section,
  project,
  onDone,
}: {
  section: SectionKey
  project: ProjectDetail
  onDone: () => void
}) {
  const props = { project, onDone }
  switch (section) {
    case 'basic':
      return <BasicSection {...props} />
    case 'location':
      return <LocationSection {...props} />
    case 'contact':
      return <ContactSection {...props} />
    case 'legal':
      return <LegalSection {...props} />
    case 'obligation':
      return <ObligationSection {...props} />
    case 'documents':
      return <DocumentsSection {...props} />
    case 'price':
      return <PriceSection {...props} />
  }
}

/**
 * The registration hub (prototype `regHub`) + project details. "ບັນທຶກ" activates the
 * project directly — registration needs no approval.
 */
export function ProjectDetailPage() {
  const { t } = useTranslation()
  const { projectId } = useParams({ from: '/_app/projects/$projectId' })
  const navigate = useNavigate()
  const { data: p, isLoading, isError, refetch } = useProjectQuery(projectId)
  const canManage = useCan('projects.manage')
  const submit = useSubmitProject(projectId)
  const [open, setOpen] = useState<SectionKey | null>(null)
  const [error, setError] = useState<string>()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  if (isLoading) return <LoadingState />
  if (isError || !p)
    return (
      <EmptyState
        title={t('modules.common.notFound')}
        action={
          <Button onClick={() => refetch()}>{t('modules.common.retry')}</Button>
        }
      />
    )

  const editable = p.editable && canManage
  const inProgress = SUBMITTABLE.includes(p.status)
  const canSubmit = editable && inProgress
  const done = SECTION_KEYS.filter((k) => p.sections[k]).length
  const steps = [
    t('modules.projects.steps.search'),
    t('modules.projects.steps.duplicates'),
    t('modules.projects.steps.profile'),
    t('modules.projects.steps.done'),
  ]

  async function onSubmit() {
    setError(undefined)
    try {
      await submit.mutateAsync(undefined)
      setSubmitted(true)
      document.getElementById('app-scroll')?.scrollTo({ top: 0 })
    } catch (e) {
      if (e instanceof ApiError && e.code === 'incomplete_sections')
        setError(t('modules.projects.hub.incomplete'))
      else setError(errorText(e, t('modules.common.loadError')))
    }
  }

  async function onDelete() {
    setDeleting(true)
    try {
      await projectsApi.remove(projectId)
      toast.success(t('modules.projects.hub.deleted'))
      navigate({ to: '/projects' })
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/projects">
          <ArrowLeft className="mr-2 h-4 w-4" /> {t('modules.common.back')}
        </Link>
      </Button>

      <div>
        <h1 className="m-0 font-bold text-2xl leading-snug">
          {p.company.name}
        </h1>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-muted-foreground">
          <span>
            {p.code} · {p.name} · {t(`modules.projects.sector.${p.sector}`)}
          </span>
          <ProjectStatusChip status={p.status} />
        </div>
      </div>

      <Stepper steps={steps} current={inProgress ? 2 : 3} />

      {submitted ? (
        <SubmittedCard
          name={p.company.name}
          onView={() => setSubmitted(false)}
        />
      ) : (
        <>
          <div className="grid items-start gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            {/* ── Hub — or, while a section is open, that section's form in its place (prototype `regSec`) ── */}
            {open ? (
              <Card>
                <CardHeader>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="-ml-2 w-fit"
                    onClick={() => setOpen(null)}
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    {t('modules.common.back')}
                  </Button>
                  <CardTitle className="text-base">
                    {SECTION_KEYS.indexOf(open) + 1}.{' '}
                    {t(`modules.projects.sections.${open}.title`)}
                  </CardTitle>
                  <p className="m-0 text-muted-foreground text-sm">
                    {t(`modules.projects.sections.${open}.hint`)}
                  </p>
                </CardHeader>
                <CardContent>
                  <SectionForm
                    section={open}
                    project={p}
                    onDone={() => setOpen(null)}
                  />
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    {t('modules.projects.steps.profile')}
                  </CardTitle>
                  <p className="m-0 text-muted-foreground text-sm">
                    {t('modules.projects.hub.filled', {
                      done,
                      total: SECTION_KEYS.length,
                    })}
                  </p>
                  <Progress
                    value={(done / SECTION_KEYS.length) * 100}
                    className="mt-2"
                  />
                </CardHeader>
                <CardContent>
                  {!editable && (
                    <div className="mb-3 flex items-center gap-2 rounded-lg bg-muted p-3 text-muted-foreground text-sm">
                      <Lock className="h-4 w-4" />{' '}
                      {t('modules.projects.hub.locked')}
                    </div>
                  )}
                  {SECTION_KEYS.map((key, i) => {
                    // Documents may be added in any status; everything else only while editable.
                    const canOpen =
                      canManage && (editable || key === 'documents')
                    return (
                      <SectionRow
                        key={key}
                        index={i + 1}
                        title={t(`modules.projects.sections.${key}.title`)}
                        hint={t(`modules.projects.sections.${key}.hint`)}
                        complete={p.sections[key]}
                        required={REQUIRED_SECTIONS.includes(key)}
                        disabled={!canOpen}
                        onOpen={() => {
                          setOpen(key)
                          document
                            .getElementById('app-scroll')
                            ?.scrollTo({ top: 0 })
                        }}
                      />
                    )
                  })}
                  {error && (
                    <p className="mt-2 mb-0 text-red-600 text-sm">{error}</p>
                  )}
                  {canSubmit && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button onClick={onSubmit} disabled={submit.isPending}>
                        {submit.isPending && (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        {t('modules.projects.hub.submit')}
                      </Button>
                      {p.status === 'DRAFT' && (
                        <Button
                          variant="outline"
                          className="text-red-600"
                          onClick={() => setConfirmDelete(true)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />{' '}
                          {t('modules.projects.hub.delete')}
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <div className="space-y-6">
              {p.schedule && (
                <AutoGenerateCard p={p} s={p.schedule} canManage={editable} />
              )}
              <DetailsCard p={p} />
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t('modules.projects.hub.deleteConfirm')}
        description={`${p.code} · ${p.name}`}
        onConfirm={onDelete}
        isLoading={deleting}
      />
    </div>
  )
}

/** Shown right after "ບັນທຶກ" activates the project (prototype `regDone`). */
function SubmittedCard({ name, onView }: { name: string; onView: () => void }) {
  const { t } = useTranslation()
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-primary/10 text-primary">
          <Check className="h-7 w-7" />
        </span>
        <h2 className="m-0 mt-2 font-bold text-base">
          {t('modules.projects.hub.submitted')}
        </h2>
        <p className="m-0 text-muted-foreground text-sm">{name}</p>
        <p className="m-0 text-muted-foreground text-sm">
          {t('modules.projects.hub.submittedHint')}
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Button onClick={onView}>
            {t('modules.projects.hub.viewProfile')}
          </Button>
          <Button asChild variant="outline">
            <Link to="/projects/register">
              {t('modules.projects.hub.registerAnother')}
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function DetailsCard({ p }: { p: ProjectDetail }) {
  const { t } = useTranslation()
  const lic = p.licenses.find((l) => l.type === 'BUSINESS_LICENSE')
  const contact = p.company.primary_contact
  const rows: Array<[string, React.ReactNode]> = [
    [
      t('modules.projects.detail.company'),
      `${p.company.name}${p.company.name_en ? ` (${p.company.name_en})` : ''}`,
    ],
    [t('modules.common.tin'), p.company.tin],
    [
      t('modules.projects.detail.capacity'),
      p.capacity_value
        ? `${Number(p.capacity_value).toLocaleString('en-US')} ${p.capacity_unit ? t(`modules.projects.unit.${p.capacity_unit}`) : ''}`
        : '—',
    ],
    [
      t('modules.projects.detail.location'),
      [p.village, p.district, p.province].filter(Boolean).join(', ') || '—',
    ],
    [
      t('modules.projects.sections.contact.title'),
      contact ? `${contact.full_name} · ${contact.phone ?? ''}` : '—',
    ],
    [
      t('modules.projects.detail.license'),
      lic ? (
        <>
          {lic.number}{' '}
          <Chip tone="muted">
            {dmy(lic.issued_date)} – {dmy(lic.expiry_date)}
          </Chip>
        </>
      ) : (
        '—'
      ),
    ],
  ]
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {t('modules.projects.detail.details')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="m-0 text-right">{v}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}
