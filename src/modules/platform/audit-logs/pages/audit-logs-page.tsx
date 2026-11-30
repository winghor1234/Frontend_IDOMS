import { Link } from '@tanstack/react-router'
import type { ColumnDef } from '@tanstack/react-table'
import {
  Activity,
  Clock,
  FileSearch,
  Plus,
  Trash2,
  UserCog,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { authStore } from '@/core/auth/auth-store'
import { useDebounce } from '@/core/hooks/use-debounce'
import { formatDateTime, formatRelative } from '@/core/utils/date'
import type { PlatformAuditLog } from '@/modules/platform/audit-logs/api/queries'
import { usePlatformAuditLogsQuery } from '@/modules/platform/audit-logs/api/queries'
import { usePlatformUsersQuery } from '@/modules/platform/users/api/queries'
import {
  type StatItem,
  StatsCardsRow,
} from '@/shared/components/data-display/stats-cards-row'
import { SearchInput } from '@/shared/components/form/search-input'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/shared/components/ui/avatar'
import { Badge } from '@/shared/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { userInitials, userLabel } from '@/shared/lib/user-label'
import { DataTable } from '@/shared/table/data-table'
import { TableToolbar } from '@/shared/table/table-toolbar'

function actionTone(action: string): {
  label: string
  variant: 'success' | 'destructive' | 'warning' | 'outline' | 'secondary'
  Icon: React.ComponentType<{ className?: string }>
} {
  const lower = action.toLowerCase()
  if (
    lower.includes('create') ||
    lower.includes('add') ||
    lower.includes('invite')
  ) {
    return { label: action, variant: 'success', Icon: Plus }
  }
  if (
    lower.includes('delete') ||
    lower.includes('remove') ||
    lower.includes('revoke')
  ) {
    return { label: action, variant: 'destructive', Icon: Trash2 }
  }
  if (
    lower.includes('update') ||
    lower.includes('change') ||
    lower.includes('assign')
  ) {
    return { label: action, variant: 'warning', Icon: UserCog }
  }
  return { label: action, variant: 'outline', Icon: Activity }
}

export function AuditLogsPage() {
  const { t } = useTranslation()
  const org = authStore((s) => s.organization)
  const { data: logs = [], isLoading } = usePlatformAuditLogsQuery(org?.id)
  const { data: members = [] } = usePlatformUsersQuery(org?.id)

  const [search, setSearch] = useState('')
  const debounced = useDebounce(search)
  const [actionFilter, setActionFilter] = useState<string>('all')
  const [entityFilter, setEntityFilter] = useState<string>('all')
  const [userFilter, setUserFilter] = useState<string>('all')

  const usersById = useMemo(() => {
    const m = new Map<string, (typeof members)[number]>()
    for (const u of members) m.set(u.id, u)
    return m
  }, [members])

  const distinctActions = useMemo(
    () => Array.from(new Set(logs.map((l) => l.action))).sort(),
    [logs]
  )
  const distinctEntities = useMemo(
    () => Array.from(new Set(logs.map((l) => l.entity_type))).sort(),
    [logs]
  )

  const filtered = useMemo(() => {
    const needle = debounced.trim().toLowerCase()
    return logs.filter((l) => {
      if (actionFilter !== 'all' && l.action !== actionFilter) return false
      if (entityFilter !== 'all' && l.entity_type !== entityFilter) return false
      if (userFilter !== 'all' && l.user_id !== userFilter) return false
      if (!needle) return true
      return (
        l.action.toLowerCase().includes(needle) ||
        l.entity_type.toLowerCase().includes(needle) ||
        (l.entity_id ?? '').toLowerCase().includes(needle)
      )
    })
  }, [logs, debounced, actionFilter, entityFilter, userFilter])

  const stats = useMemo<StatItem[]>(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const todayCount = logs.filter(
      (l) => new Date(l.created_at).getTime() >= today.getTime()
    ).length
    const weekAgo = today.getTime() - 7 * 24 * 60 * 60 * 1000
    const weekCount = logs.filter(
      (l) => new Date(l.created_at).getTime() >= weekAgo
    ).length
    const distinctUsers = new Set(logs.map((l) => l.user_id).filter(Boolean))
      .size
    return [
      {
        id: 'total',
        label: 'Events captured',
        value: logs.length,
        icon: <FileSearch />,
      },
      {
        id: 'today',
        label: 'Today',
        value: todayCount,
        icon: <Clock />,
        tone: 'accent',
      },
      {
        id: 'week',
        label: 'Last 7 days',
        value: weekCount,
        icon: <Activity />,
      },
      {
        id: 'actors',
        label: 'Distinct actors',
        value: distinctUsers,
        icon: <UserCog />,
      },
    ]
  }, [logs])

  const columns: ColumnDef<PlatformAuditLog, unknown>[] = [
    {
      id: 'event',
      header: 'Event',
      cell: ({ row }) => {
        const { variant, Icon } = actionTone(row.original.action)
        return (
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted/60">
              <Icon className="h-3.5 w-3.5" />
            </span>
            <div>
              <Badge variant={variant} className="font-mono text-[10px]">
                {row.original.action}
              </Badge>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {row.original.entity_type}
                {row.original.entity_id && (
                  <span className="ml-1 font-mono text-[10px]">
                    · {row.original.entity_id.slice(0, 8)}…
                  </span>
                )}
              </p>
            </div>
          </div>
        )
      },
    },
    {
      id: 'actor',
      header: 'Actor',
      cell: ({ row }) => {
        const user = row.original.user_id
          ? usersById.get(row.original.user_id)
          : undefined
        if (!user) {
          return (
            <span className="text-xs text-muted-foreground">
              {row.original.user_id ? 'External' : 'System'}
            </span>
          )
        }
        return (
          <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
              <AvatarImage src={user.avatar_url ?? undefined} />
              <AvatarFallback className="text-[10px]">
                {userInitials(user)}
              </AvatarFallback>
            </Avatar>
            <Link
              to="/platform/users/$userId"
              params={{ userId: user.id }}
              className="text-sm hover:underline"
            >
              {userLabel(user)}
            </Link>
          </div>
        )
      },
    },
    {
      id: 'when',
      header: 'When',
      cell: ({ row }) => (
        <div>
          <p className="text-sm">{formatRelative(row.original.created_at)}</p>
          <p className="text-xs text-muted-foreground">
            {formatDateTime(row.original.created_at)}
          </p>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('auditLogs.title')}
        description={t('auditLogs.subtitle')}
      />

      <StatsCardsRow items={stats} isLoading={isLoading} />

      <TableToolbar
        left={
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={t('auditLogs.searchPlaceholder')}
            />
            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="h-9 w-40">
                <SelectValue placeholder={t('auditLogs.filterAction')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('auditLogs.allActions')}</SelectItem>
                {distinctActions.map((a) => (
                  <SelectItem key={a} value={a}>
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={entityFilter} onValueChange={setEntityFilter}>
              <SelectTrigger className="h-9 w-40">
                <SelectValue placeholder={t('auditLogs.filterEntity')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {t('auditLogs.allEntities')}
                </SelectItem>
                {distinctEntities.map((e) => (
                  <SelectItem key={e} value={e}>
                    {e}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={userFilter} onValueChange={setUserFilter}>
              <SelectTrigger className="h-9 w-44">
                <SelectValue placeholder={t('auditLogs.filterActor')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('auditLogs.allActors')}</SelectItem>
                {members.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {userLabel(m)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
      />

      {filtered.length === 0 && !isLoading ? (
        <EmptyState
          icon={<FileSearch className="h-10 w-10" />}
          title={
            logs.length === 0
              ? t('auditLogs.emptyTitle')
              : t('auditLogs.noMatchesTitle')
          }
          description={
            logs.length === 0
              ? t('auditLogs.emptyHint')
              : t('auditLogs.noMatchesHint')
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={filtered}
          isLoading={isLoading}
          keyExtractor={(l) => l.id}
          emptyMessage="No audit logs"
        />
      )}
    </div>
  )
}
