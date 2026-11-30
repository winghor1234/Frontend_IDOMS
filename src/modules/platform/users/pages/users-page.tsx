import { Link } from '@tanstack/react-router'
import {
  CircleSlash,
  Download,
  Send,
  ShieldCheck,
  Upload,
  UserCheck,
  UserPlus,
  Users as UsersIcon,
  UserX,
} from 'lucide-react'

import { PageHeader } from '@/shared/components/layout/page-header'
import { Button } from '@/shared/components/ui/button'
import { StatCard, StatCardGrid } from '@/shared/components/ui/stat-card'

import { UsersListContent } from './UsersListContent'
import { useUserListController } from './useUserListController'

export function UsersPage() {
  const c = useUserListController()
  const { t } = c
  const s = c.stats
  const total = s?.total ?? 0
  const mfa = s?.mfa_enabled ?? 0
  const statsLoading = c.isLoading && !s

  const inviteButton = (
    <Button size="sm" asChild>
      <Link to="/platform/users/create">
        <UserPlus className="mr-2 h-4 w-4" />
        {t('users.page.invite')}
      </Link>
    </Button>
  )

  const importButton = (
    <Button size="sm" variant="outline" asChild>
      <Link to="/platform/users/import">
        <Upload className="mr-2 h-4 w-4" />
        {t('users.page.import')}
      </Link>
    </Button>
  )

  const exportButton = (
    <Button size="sm" variant="outline" asChild>
      <Link to="/platform/users/export">
        <Download className="mr-2 h-4 w-4" />
        {t('users.page.export')}
      </Link>
    </Button>
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('users.page.title')}
        description={t('users.page.description')}
        actions={
          c.canManage ? (
            <div className="flex flex-wrap items-center gap-2">
              {exportButton}
              {importButton}
              {inviteButton}
            </div>
          ) : undefined
        }
      />

      <StatCardGrid className="lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label={t('users.stats.total')}
          value={total}
          icon={<UsersIcon />}
          isLoading={statsLoading}
          active={!c.statusFilter}
          onSelect={() => c.handleSelectStatus(undefined)}
          selectLabel={t('users.stats.total')}
        />
        <StatCard
          label={t('users.status.active')}
          value={s?.active ?? 0}
          icon={<UserCheck />}
          accent="success"
          isLoading={statsLoading}
          active={c.statusFilter === 'ACTIVE'}
          onSelect={() => c.handleSelectStatus('ACTIVE')}
          selectLabel={t('users.status.active')}
        />
        <StatCard
          label={t('users.status.inactive')}
          value={s?.inactive ?? 0}
          icon={<UserX />}
          isLoading={statsLoading}
          active={c.statusFilter === 'INACTIVE'}
          onSelect={() => c.handleSelectStatus('INACTIVE')}
          selectLabel={t('users.status.inactive')}
        />
        <StatCard
          label={t('users.status.suspended')}
          value={s?.suspended ?? 0}
          icon={<CircleSlash />}
          accent={(s?.suspended ?? 0) > 0 ? 'danger' : 'default'}
          isLoading={statsLoading}
          active={c.statusFilter === 'SUSPENDED'}
          onSelect={() => c.handleSelectStatus('SUSPENDED')}
          selectLabel={t('users.status.suspended')}
        />
        <StatCard
          label={t('users.stats.pending')}
          value={s?.pending ?? 0}
          icon={<Send />}
          accent={(s?.pending ?? 0) > 0 ? 'warning' : 'default'}
          isLoading={statsLoading}
          active={c.statusFilter === 'PENDING'}
          onSelect={() => c.handleSelectStatus('PENDING')}
          selectLabel={t('users.stats.pending')}
        />
        <StatCard
          label={t('users.stats.mfa')}
          value={total ? `${Math.round((mfa / total) * 100)}%` : '0%'}
          icon={<ShieldCheck />}
          accent={total && mfa / total > 0.5 ? 'success' : 'default'}
          isLoading={statsLoading}
        />
      </StatCardGrid>

      <UsersListContent c={c} />
    </div>
  )
}
