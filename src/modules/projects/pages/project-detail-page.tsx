import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { AlertTriangle, ArrowLeft, Loader2, Lock, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { ApiError } from '@/core/api/api-error'
import { useCan } from '@/core/permissions/permission-hooks'
import { formatDate } from '@/core/utils/date'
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
import { errorText, useProjectQuery, useSubmitProject } from '../api/queries'
import { ApprovalTimeline } from '../components/approval-timeline'
import {
  DecideBlockNote,
  DecisionBox,
  useDecideBlock,
} from '../components/decision-box'
import { SectionRow } from '../components/section-row'
import {
  BasicSection,
  ContactSection,
  DocumentsSection,
  LegalSection,
  LocationSection,
  ObligationSection,
  PriceSection,
} from '../components/sections'
import { Chip, ProjectStatusChip } from '../components/status-chip'
import { Stepper } from '../components/stepper'
import { dmy } from '../model/constants'
import {
  type ProjectDetail,
  REQUIRED_SECTIONS,
  SECTION_KEYS,
  type SectionKey,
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
 * The registration hub (prototype `regHub`) + project details and the approval chain.
 * Editable while DRAFT / RETURNED; read-only once submitted.
 */
export function ProjectDetailPage() {
  const { t } = useTranslation()
  const { projectId } = useParams({ from: '/_app/projects/$projectId' })
  const navigate = useNavigate()
  const { data: p, isLoading, isError, refetch } = useProjectQuery(projectId)
  const canManage = useCan('projects.manage')
  const block = useDecideBlock(p?.approval)
  const canDecide = block === null
  const submit = useSubmitProject(projectId)
  const [open, setOpen] = useState<SectionKey | null>(null)
  const [error, setError] = useState<string>()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (isLoading) return <LoadingState />
  if (isError || !p)
    return (
      <EmptyState
        title={t('modules.projects.common.notFound')}
        action={
          <Button onClick={() => refetch()}>
            {t('modules.projects.common.retry')}
          </Button>
        }
      />
    )

  const editable = p.editable && canManage
  // Editing never ends with submission; submitting is only for drafts and returned projects.
  const canSubmit =
    editable && (p.status === 'DRAFT' || p.status === 'RETURNED')
  const done = SECTION_KEYS.filter((k) => p.sections[k]).length
  const steps = [
    t('modules.projects.steps.search'),
    t('modules.projects.steps.duplicates'),
    t('modules.projects.steps.profile'),
    t('modules.projects.steps.done'),
  ]
  const stepIndex =
    p.status === 'DRAFT' || p.status === 'RETURNED'
      ? 2
      : p.status === 'ACTIVE'
        ? 4
        : 3
  const lastReturn =
    p.status === 'RETURNED'
      ? p.approval_history.find((h) => h.status === 'RETURNED')
      : undefined
  const returnReason = lastReturn?.steps.find(
    (s) => s.decision === 'RETURNED'
  )?.comment

  async function onSubmit() {
    setError(undefined)
    try {
      await submit.mutateAsync(undefined)
      toast.success(t('modules.projects.hub.submitted'))
    } catch (e) {
      if (e instanceof ApiError && e.code === 'incomplete_sections')
        setError(t('modules.projects.hub.incomplete'))
      else setError(errorText(e, t('modules.projects.common.loadError')))
    }
  }

  async function onDelete() {
    setDeleting(true)
    try {
      await projectsApi.remove(projectId)
      toast.success(t('modules.projects.hub.deleted'))
      navigate({ to: '/projects' })
    } catch (e) {
      toast.error(errorText(e, t('modules.projects.common.loadError')))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/projects">
          <ArrowLeft className="mr-2 h-4 w-4" />{' '}
          {t('modules.projects.common.back')}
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

      <Stepper steps={steps} current={stepIndex} />

      {returnReason && (
        <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-red-800 text-sm dark:bg-red-950 dark:text-red-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {t('modules.projects.hub.returnedBanner', { reason: returnReason })}
        </div>
      )}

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
                {t('modules.projects.common.back')}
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
                const canOpen = canManage && (editable || key === 'documents')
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
          {/* ── Approval ── */}
          <Card className={canDecide ? 'border-2 border-primary' : undefined}>
            <CardHeader>
              <CardTitle className="text-base">
                {t('modules.projects.detail.approval')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {p.approval_history.length === 0 ? (
                <p className="m-0 text-muted-foreground text-sm">
                  {t('modules.projects.detail.noHistory')}
                </p>
              ) : (
                p.approval_history.map((r) => (
                  <div
                    key={r.id}
                    className="space-y-2 border-b pb-4 last:border-0 last:pb-0"
                  >
                    <small className="block text-muted-foreground">
                      {t('modules.projects.approval.submittedAt', {
                        date: formatDate(r.submitted_at),
                      })}
                    </small>
                    <ApprovalTimeline request={r} />
                  </div>
                ))
              )}
              <DecideBlockNote block={block} />
              {canDecide && p.approval && (
                <div className="space-y-2 rounded-lg bg-muted/50 p-3">
                  <b className="block text-sm">
                    {t('modules.projects.approval.yourTurn', {
                      step: p.approval.current_step,
                    })}
                  </b>
                  <DecisionBox entityId={p.id} />
                </div>
              )}
            </CardContent>
          </Card>

          <DetailsCard p={p} />
        </div>
      </div>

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

function DetailsCard({ p }: { p: ProjectDetail }) {
  const { t } = useTranslation()
  const lic = p.licenses.find((l) => l.type === 'BUSINESS_LICENSE')
  const contact = p.company.primary_contact
  const rows: Array<[string, React.ReactNode]> = [
    [
      t('modules.projects.detail.company'),
      `${p.company.name}${p.company.name_en ? ` (${p.company.name_en})` : ''}`,
    ],
    [t('modules.projects.common.tin'), p.company.tin],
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
