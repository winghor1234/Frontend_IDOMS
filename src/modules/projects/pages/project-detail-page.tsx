import { Link, useNavigate, useParams } from '@tanstack/react-router'
import {
  AlertTriangle,
  Ban,
  Bell,
  ClipboardCheck,
  Clock,
  FilePlus2,
  Info,
  Pencil,
  Power,
  Trash2,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { DetailTitle } from '@/modules/common/components/detail-title'
import { SummaryStrip } from '@/modules/common/components/summary-strip'
import { dmy, kip } from '@/modules/common/model/constants'
import { useObligationsQuery } from '@/modules/obligations/api/queries'
import { ConfirmDialog } from '@/shared/components/feedback/confirm-dialog'
import { Button } from '@/shared/components/ui/button'
import { useDeleteProject } from '../api/queries'
import { AutoGenerateCard } from '../components/auto-generate-card'
import { ContactCard, UpcomingCard } from '../components/biz-detail-aside'
import { BizDetailTabs } from '../components/biz-detail-tabs'
import { ProjectLoader } from '../components/project-loader'
import {
  ComplianceChip,
  ProjectStatusChip,
} from '../components/project-status-chip'
import { useBizActions } from '../hooks/use-biz-actions'
import { daysLeft, isExpiring } from '../model/biz.rules'
import { type ProjectDetail, SUBMITTABLE } from '../model/types'

/** ລາຍລະອຽດໜ່ວຍທຸລະກິດ (design `Biz` detail): header, banners, key facts, tabs, aside. */
export function ProjectDetailPage() {
  const { projectId } = useParams({ from: '/_app/projects/$projectId/' })
  return (
    <ProjectLoader id={projectId}>{(p) => <DetailView p={p} />}</ProjectLoader>
  )
}

function DetailView({ p }: { p: ProjectDetail }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.detail',
  })
  const canManage = useCan('projects.manage')
  const obligations =
    useObligationsQuery({
      project_id: p.id,
      sort: 'due_date',
      order: 'desc',
      limit: 100,
    }).data?.items ?? []
  const licenseEnd =
    p.licenses.find((l) => l.type === 'BUSINESS_LICENSE')?.expiry_date ?? null
  const days = daysLeft(licenseEnd)
  const s = p.schedule
  const facts = [
    {
      label: k('owed'),
      value: kip(p.owed),
      className: Number(p.owed) > 0 ? 'text-(--tone-bad)' : undefined,
    },
    {
      label: k('score'),
      value:
        p.compliance.score === null ? k('notScored') : `${p.compliance.score}%`,
    },
    {
      label: k('openComplaints'),
      value: String(p.open_complaints),
      className: p.open_complaints > 0 ? 'text-(--tone-warn)' : undefined,
    },
    {
      label: k('licenseEnd'),
      value: dmy(licenseEnd),
      className: isExpiring(days) ? 'text-(--tone-warn)' : undefined,
    },
    {
      label: k('cycle'),
      value: s
        ? `${t(`modules.projects.schedule.freq.${s.frequency}`)} · ${kip(s.amount)}`
        : '—',
    },
    { label: k('branch'), value: p.company.branch?.name ?? '—' },
  ]

  return (
    <div className="space-y-5">
      <DetailTitle
        listTo="/projects"
        listLabel={t('modules.projects.list.title')}
        current={p.company.name}
        backLabel={t('modules.common.back')}
        title={
          <>
            {p.company.name}
            <ComplianceChip compliance={p.compliance} />
            {p.status !== 'ACTIVE' && <ProjectStatusChip status={p.status} />}
          </>
        }
        sub={[
          p.company.name_en,
          `${t('modules.common.tin')} ${p.company.tin}`,
          t(`modules.projects.sector.${p.sector}`),
        ]
          .filter(Boolean)
          .join(' · ')}
        actions={<HeaderActions p={p} />}
      />

      <StatusBanners p={p} days={days} canManage={canManage} />
      <SummaryStrip cells={facts} />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <BizDetailTabs p={p} obligations={obligations} />
        <aside className="space-y-4">
          <ContactCard p={p} />
          <UpcomingCard items={obligations} />
          {s && (
            <AutoGenerateCard p={p} s={s} canManage={canManage && p.editable} />
          )}
        </aside>
      </div>
    </div>
  )
}

/** Unfinished registration, switched off, licence running out. */
function StatusBanners({
  p,
  days,
  canManage,
}: {
  p: ProjectDetail
  days: number | null
  canManage: boolean
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.detail',
  })
  const canNotify = useCan('messaging.send')
  const draft = SUBMITTABLE.includes(p.status)
  return (
    <>
      <ApprovalBanner p={p} />
      {draft && (
        <Banner tone="info" icon={Info}>
          {k('draftBanner')}{' '}
          {p.missing_sections.length > 0 &&
            k('draftMissing', {
              list: p.missing_sections
                .map((m) => t(`modules.projects.sections.${m}.title`))
                .join(', '),
            })}{' '}
          {canManage && (
            <Link
              to="/projects/register"
              search={{ project: p.id }}
              className="font-semibold underline"
            >
              {k('continue')}
            </Link>
          )}
        </Banner>
      )}
      {p.status === 'SUSPENDED' && (
        <Banner tone="warn" icon={Ban}>
          {k('suspendedBanner', {
            date: dmy(p.suspended_at),
            reason: p.suspended_reason ?? '—',
          })}
        </Banner>
      )}
      {!draft && isExpiring(days) && (
        <Banner tone="warn" icon={AlertTriangle}>
          {days !== null && days < 0
            ? k('licenseExpired', { count: -days })
            : k('licenseExpiring', { count: days ?? 0 })}{' '}
          {canNotify && (
            <Link
              to="/messaging/new"
              search={{ companies: p.company.id }}
              className="inline-flex items-center gap-1 font-semibold underline"
            >
              <Bell aria-hidden className="size-3.5" />
              {k('notify')}
            </Link>
          )}
        </Banner>
      )}
    </>
  )
}

/** Where the registration request stands: waiting, sent back (why) or rejected (why). */
function ApprovalBanner({ p }: { p: ProjectDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.detail',
  })
  const a = p.approval
  if (!a) return null
  if (p.status === 'PENDING_REVIEW')
    return (
      <Banner tone="info" icon={Clock}>
        {k('pendingBanner')}{' '}
        <Link
          to="/approvals/$requestId"
          params={{ requestId: a.request_id }}
          className="font-semibold underline"
        >
          {k('viewRequest')}
        </Link>
      </Banner>
    )
  if (p.status === 'RETURNED')
    return (
      <Banner tone="warn" icon={AlertTriangle}>
        {k('returnedBanner', { reason: a.comment ?? '—' })}
      </Banner>
    )
  if (p.status === 'CLOSED' && a.status === 'REJECTED')
    return (
      <Banner tone="bad" icon={XCircle}>
        {k('rejectedBanner', { reason: a.comment ?? '—' })}
      </Banner>
    )
  return null
}

function HeaderActions({ p }: { p: ProjectDetail }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.detail',
  })
  const navigate = useNavigate()
  const canManage = useCan('projects.manage')
  const canCreate = useCan('obligations.manage')
  const canAudit = useCan('audits.manage')
  const actions = useBizActions()
  const remove = useDeleteProject()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const target = { id: p.id, name: p.company.name }
  const draft = SUBMITTABLE.includes(p.status)

  async function onDelete() {
    try {
      await remove.mutateAsync(p.id)
      toast.success(k('deleted'))
      navigate({ to: '/projects' })
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <>
      {canManage && p.editable && !draft && (
        <Button asChild variant="outline">
          <Link to="/projects/$projectId/edit" params={{ projectId: p.id }}>
            <Pencil className="mr-2 size-4" />
            {k('edit')}
          </Link>
        </Button>
      )}
      {canManage && p.status === 'DRAFT' && (
        <Button variant="outline" onClick={() => setConfirmDelete(true)}>
          <Trash2 className="mr-2 size-4" />
          {k('deleteDraft')}
        </Button>
      )}
      {canManage && p.status === 'ACTIVE' && (
        <Button variant="outline" onClick={() => actions.askSuspend(target)}>
          <Ban className="mr-2 size-4" />
          {k('suspend')}
        </Button>
      )}
      {canManage && p.status === 'SUSPENDED' && (
        <Button
          variant="outline"
          disabled={actions.reactivating}
          onClick={() => actions.reactivate(target)}
        >
          <Power className="mr-2 size-4" />
          {k('reactivate')}
        </Button>
      )}
      {canAudit && (p.status === 'ACTIVE' || p.status === 'SUSPENDED') && (
        <Button asChild variant="outline">
          <Link
            to="/audits/new"
            search={{ project: p.id, label: p.company.name }}
          >
            <ClipboardCheck className="mr-2 size-4" />
            {k('openAudit')}
          </Link>
        </Button>
      )}
      {canCreate && p.status === 'ACTIVE' && (
        <Button onClick={() => actions.createObligation(p.id)}>
          <FilePlus2 className="mr-2 size-4" />
          {k('createObligation')}
        </Button>
      )}
      {actions.dialog}
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={k('deleteConfirm')}
        description={`${p.code} · ${p.company.name}`}
        onConfirm={onDelete}
        isLoading={remove.isPending}
      />
    </>
  )
}
