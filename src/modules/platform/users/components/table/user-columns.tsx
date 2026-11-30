import type { ColumnDef } from '@tanstack/react-table'
import type { TFunction } from 'i18next'

import { formatRelative } from '@/core/utils/date'
import { Badge } from '@/shared/components/ui/badge'
import { createSelectColumn } from '@/shared/table/select-column'
import type { TableSelection } from '@/shared/table/use-table-selection'

import type { PlatformMember } from '../../api/types'
import { MemberCell } from './MemberCell'
import { UserRowActions, type UserRowActionsHandlers } from './UserRowActions'
import { UserStatusControl } from './UserStatusControl'

export type BuildUserColumnsOptions = {
  t: TFunction
  canManage: boolean
  currentUserId?: string
  selection?: TableSelection<PlatformMember>
  statusPendingId?: string | null
  handlers: UserRowActionsHandlers
}

export function buildUserColumns({
  t,
  canManage,
  currentUserId,
  selection,
  statusPendingId,
  handlers,
}: BuildUserColumnsOptions): ColumnDef<PlatformMember>[] {
  const isSelfOf = (m: PlatformMember) => currentUserId === m.id

  return [
    ...(canManage && selection
      ? [createSelectColumn(selection, 'member')]
      : []),
    {
      id: 'member',
      header: t('users.columns.member'),
      enableSorting: false,
      cell: ({ row }) => <MemberCell member={row.original} />,
    },
    {
      id: 'role',
      header: t('users.columns.role'),
      enableSorting: false,
      size: 150,
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Badge variant="outline" className="font-normal">
            {row.original.role?.name ?? '—'}
          </Badge>
          {row.original.is_owner && (
            <Badge variant="secondary" className="text-[10px]">
              {t('users.member.ownerBadge')}
            </Badge>
          )}
        </div>
      ),
    },
    {
      id: 'status',
      header: t('users.columns.status'),
      enableSorting: false,
      size: 150,
      cell: ({ row }) => (
        <UserStatusControl
          member={row.original}
          canManage={canManage}
          isSelf={isSelfOf(row.original)}
          pending={statusPendingId === row.original.id}
          onSetStatus={handlers.onSetStatus}
          onSuspend={handlers.onSuspend}
        />
      ),
    },
    {
      id: 'lastActivity',
      header: t('users.columns.lastActivity'),
      enableSorting: false,
      size: 120,
      cell: ({ row }) =>
        row.original.last_login_at ? (
          <span className="text-muted-foreground text-sm">
            {formatRelative(row.original.last_login_at)}
          </span>
        ) : (
          <span className="text-muted-foreground text-xs">
            {t('users.member.never')}
          </span>
        ),
    },
    {
      id: 'actions',
      header: '',
      enableSorting: false,
      size: 56,
      cell: ({ row }) => (
        <UserRowActions
          member={row.original}
          canManage={canManage}
          isSelf={isSelfOf(row.original)}
          statusPending={statusPendingId === row.original.id}
          {...handlers}
        />
      ),
    },
  ]
}
