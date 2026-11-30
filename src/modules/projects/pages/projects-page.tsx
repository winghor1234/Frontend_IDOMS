import { Link } from '@tanstack/react-router'
import { Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useCan } from '@/core/permissions/permission-hooks'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { useProjectsQuery } from '../api/queries'
import { KpiTile } from '../components/kpi-tile'
import { Chip, ProjectStatusChip } from '../components/status-chip'
import { daysUntil, dmy, EXPIRY_WARN_DAYS } from '../model/constants'
import {
  PROJECT_STATUSES,
  type ProjectListItem,
  type ProjectStatus,
} from '../model/types'

type Filter = 'all' | 'expiring' | ProjectStatus

/** ຂຶ້ນທະບຽນ — registered companies/projects (prototype `regList`, BU-12). */
export function ProjectsPage() {
  const { t } = useTranslation()
  const canManage = useCan('projects.manage')
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  const params = {
    q: q.trim() || undefined,
    status: filter !== 'all' && filter !== 'expiring' ? filter : undefined,
    expiring_within_days: filter === 'expiring' ? EXPIRY_WARN_DAYS : undefined,
    limit: 100,
  }
  const { data, isLoading, isError, refetch } = useProjectsQuery(params)
  // KPI counts — small unfiltered queries, cached separately.
  const all = useProjectsQuery({ limit: 1 })
  const pending = useProjectsQuery({ status: 'PENDING_REVIEW', limit: 1 })
  const expiring = useProjectsQuery({
    expiring_within_days: EXPIRY_WARN_DAYS,
    limit: 1,
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('modules.projects.list.title')}
        description={t('modules.projects.list.description', {
          count: all.data?.total ?? 0,
        })}
        actions={
          canManage && (
            <Button asChild>
              <Link to="/projects/register">
                <Plus className="mr-2 h-4 w-4" />
                {t('modules.projects.list.register')}
              </Link>
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiTile
          value={all.data?.total ?? '—'}
          label={t('modules.projects.list.kpi.total')}
          tone="ink"
          active={filter === 'all'}
          onClick={() => setFilter('all')}
        />
        <KpiTile
          value={pending.data?.total ?? '—'}
          label={t('modules.projects.list.kpi.pending')}
          tone="info"
          active={filter === 'PENDING_REVIEW'}
          onClick={() => setFilter('PENDING_REVIEW')}
        />
        <KpiTile
          value={expiring.data?.total ?? '—'}
          label={t('modules.projects.list.kpi.expiring')}
          tone="bad"
          active={filter === 'expiring'}
          onClick={() => setFilter('expiring')}
        />
      </div>

      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            className="pl-9"
            placeholder={t('modules.projects.list.search')}
            aria-label={t('modules.projects.list.search')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              'all',
              ...PROJECT_STATUSES.filter(
                (s) => s !== 'CLOSED' && s !== 'SUSPENDED'
              ),
              'expiring',
            ] as Filter[]
          ).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className="rounded-full border px-3.5 py-1 text-muted-foreground text-sm aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
            >
              {f === 'all'
                ? t('modules.projects.list.all')
                : f === 'expiring'
                  ? t('modules.projects.list.expiring')
                  : t(`modules.projects.status.${f}`)}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <EmptyState
          title={t('modules.projects.common.loadError')}
          action={
            <Button onClick={() => refetch()}>
              {t('modules.projects.common.retry')}
            </Button>
          }
        />
      ) : !data?.items.length ? (
        <EmptyState
          title={
            q || filter !== 'all'
              ? t('modules.projects.list.emptyFiltered')
              : t('modules.projects.list.empty')
          }
        />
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

function ProjectRow({ p }: { p: ProjectListItem }) {
  const { t } = useTranslation()
  const days = daysUntil(p.license_expiry_date)
  return (
    <Link
      to="/projects/$projectId"
      params={{ projectId: p.id }}
      className="mb-2.5 grid grid-cols-1 items-center gap-2 rounded-xl border bg-card px-4 py-3 transition hover:border-primary sm:grid-cols-[1fr_auto_auto] sm:gap-3.5"
    >
      <div>
        <b className="block">{p.company.name}</b>
        <small className="block text-muted-foreground text-sm">
          {p.code} · {p.name !== p.company.name ? `${p.name} · ` : ''}
          {t(`modules.projects.sector.${p.sector}`)}
          {p.province ? ` · ${p.province}` : ''} ·{' '}
          {t('modules.projects.common.tin')} {p.company.tin}
        </small>
      </div>
      <Chip
        tone={
          days === null || days > EXPIRY_WARN_DAYS
            ? 'muted'
            : days < 0
              ? 'bad'
              : 'warn'
        }
        className="justify-self-start"
      >
        {p.license_expiry_date
          ? t('modules.projects.common.expires', {
              date: dmy(p.license_expiry_date),
            })
          : t('modules.projects.common.noExpiry')}
      </Chip>
      <span className="justify-self-start">
        <ProjectStatusChip status={p.status} />
      </span>
    </Link>
  )
}
