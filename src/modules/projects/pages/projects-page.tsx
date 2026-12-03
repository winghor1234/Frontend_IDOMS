import { Link, useNavigate } from '@tanstack/react-router'
import { Loader2, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { Chip } from '@/modules/common/components/status-chip'
import {
  daysUntil,
  dmy,
  EXPIRY_WARN_DAYS,
} from '@/modules/common/model/constants'
import { useCreateObligation } from '@/modules/obligations/api/queries'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useProjectsQuery } from '../api/queries'
import { ProjectStatusChip } from '../components/project-status-chip'
import type { ProjectListItem } from '../model/types'

/**
 * ຂຶ້ນທະບຽນ — prototype `regList`: the registered companies/projects, each with its business
 * license expiry and "ສ້າງພັນທະ". "＋ ລົງທະບຽນ" starts the duplicate-check flow.
 */
export function ProjectsPage() {
  const { t } = useTranslation()
  const canManage = useCan('projects.manage')
  const { data, isLoading, isError, refetch } = useProjectsQuery({ limit: 100 })

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('modules.projects.list.title')}
        description={t('modules.projects.list.description', {
          count: data?.total ?? 0,
        })}
        actions={
          canManage && (
            <Button asChild variant="outline" size="sm">
              <Link to="/projects/register">
                <Plus className="mr-1.5 h-4 w-4" />
                {t('modules.projects.list.register')}
              </Link>
            </Button>
          )
        }
      />

      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <EmptyState
          title={t('modules.common.loadError')}
          action={
            <Button onClick={() => refetch()}>
              {t('modules.common.retry')}
            </Button>
          }
        />
      ) : !data?.items.length ? (
        <EmptyState title={t('modules.projects.list.empty')} />
      ) : (
        <div>
          {data.items.map((p) => (
            <ProjectRow key={p.id} p={p} />
          ))}
        </div>
      )}
    </div>
  )
}

/** One `.srow`: name · (sector · province · TIN) · license chip · action. */
function ProjectRow({ p }: { p: ProjectListItem }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const canCreate = useCan('obligations.manage')
  const create = useCreateObligation()
  const days = daysUntil(p.license_expiry_date)
  const blockedReason =
    p.status !== 'ACTIVE'
      ? 'modules.obligations.createNeedsApproval'
      : !canCreate
        ? 'modules.obligations.createNoPermission'
        : null

  async function createObligation() {
    try {
      const o = await create.mutateAsync(p.id)
      toast.success(t('modules.obligations.created'))
      navigate({
        to: '/obligations/$obligationId',
        params: { obligationId: o.id },
      })
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <div className="mb-2.5 grid grid-cols-1 items-center gap-2 rounded-xl border bg-card px-4 py-3 sm:grid-cols-[1fr_auto_auto] sm:gap-3.5">
      <Link
        to="/projects/$projectId"
        params={{ projectId: p.id }}
        className="min-w-0 text-inherit no-underline hover:text-primary"
      >
        <b className="flex flex-wrap items-center gap-2">
          {p.company.name}
          {p.status !== 'ACTIVE' && <ProjectStatusChip status={p.status} />}
        </b>
        <small className="block text-muted-foreground text-sm">
          {p.name !== p.company.name ? `${p.name} · ` : ''}
          {t(`modules.projects.sector.${p.sector}`)}
          {p.province ? ` · ${p.province}` : ''} · {t('modules.common.tin')}{' '}
          {p.company.tin}
        </small>
      </Link>
      <Chip
        tone={days !== null && days <= EXPIRY_WARN_DAYS ? 'warn' : 'muted'}
        className="justify-self-start"
      >
        {t('modules.common.expires', {
          date: dmy(p.license_expiry_date),
        })}
      </Chip>
      {/* Always shown, as in the prototype; disabled (with the reason on hover) until the
          registration is approved or when the user may not create obligations. */}
      <span
        className="justify-self-start"
        title={blockedReason ? t(blockedReason) : undefined}
      >
        <Button
          variant="outline"
          disabled={create.isPending || blockedReason !== null}
          onClick={createObligation}
        >
          {create.isPending && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          )}
          {t('modules.obligations.create')}
        </Button>
      </span>
    </div>
  )
}
