import type { PaginationState } from '@tanstack/react-table'
import * as React from 'react'
import { useTranslation } from 'react-i18next'

import { DataTable } from '@/shared/table/data-table'
import type { TableSelection } from '@/shared/table/use-table-selection'

import type { PlatformMember } from '../../api/types'
import type { UserRowActionsHandlers } from './UserRowActions'
import { buildUserColumns } from './user-columns'

export type UserTableProps = {
  members: PlatformMember[]
  isLoading: boolean
  totalCount: number
  pageIndex: number
  pageSize: number
  onPaginationChange: (next: PaginationState) => void
  canManage: boolean
  currentUserId?: string
  selection?: TableSelection<PlatformMember>
  statusPendingId?: string | null
  handlers: UserRowActionsHandlers
  noDataMessage: string
}

export function UserTable({
  members,
  isLoading,
  totalCount,
  pageIndex,
  pageSize,
  onPaginationChange,
  canManage,
  currentUserId,
  selection,
  statusPendingId,
  handlers,
  noDataMessage,
}: UserTableProps) {
  const { t } = useTranslation()

  const columns = React.useMemo(
    () =>
      buildUserColumns({
        t,
        canManage,
        currentUserId,
        selection,
        statusPendingId,
        handlers,
      }),
    [t, canManage, currentUserId, selection, statusPendingId, handlers]
  )

  return (
    <DataTable
      columns={columns}
      data={members}
      isLoading={isLoading}
      totalCount={totalCount}
      pageIndex={pageIndex}
      pageSize={pageSize}
      onPaginationChange={onPaginationChange}
      enableSorting={false}
      stickyLastColumn
      keyExtractor={(m) => m.id}
      noDataMessage={noDataMessage}
      className="rounded-lg border bg-card"
    />
  )
}
