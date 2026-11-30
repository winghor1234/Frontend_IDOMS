import { getRouteApi } from '@tanstack/react-router'
import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { authStore } from '@/core/auth/auth-store'
import { useCan } from '@/core/permissions/permission-hooks'
import { usePlatformRolesQuery } from '@/modules/platform/roles/api/queries'
import { runBulk } from '@/shared/api/run-bulk'
import { confirm } from '@/shared/components/ui/confirm'
import { useTableState } from '@/shared/hooks/use-table-state'
import { useTableSelection } from '@/shared/table/use-table-selection'

import {
  useRemoveUserMutation,
  useSetUserStatusMutation,
} from '../api/mutations'
import {
  usePlatformMembersPageQuery,
  usePlatformUsersStatsQuery,
} from '../api/queries'
import type { MemberStatus } from '../api/types'
import { exportUsersCsv } from '../lib/export'
import { canChangeStatus } from '../model/status-meta'
import type { UsersListSearchParams } from '../model/types'
import { useMemberActions } from '../model/use-member-actions'

const usersRouteApi = getRouteApi('/_app/platform/users/')

export function useUserListController() {
  const { t } = useTranslation()
  const org = authStore((s) => s.organization)
  const currentUser = authStore((s) => s.user)
  const orgId = org?.id
  const canManage = useCan('platform.users.manage')

  const table = useTableState<UsersListSearchParams>(usersRouteApi)
  const filters = table.filters as UsersListSearchParams
  // undefined status = the "All" card (every derived status).
  const statusFilter = filters.status
  const roleFilter = filters.role_id

  const { data: roles = [] } = usePlatformRolesQuery()

  const { data: page, isLoading } = usePlatformMembersPageQuery(orgId, {
    search: table.search,
    status: statusFilter,
    role_id: roleFilter,
    limit: table.pageSize,
    offset: (table.page - 1) * table.pageSize,
  })
  const members = page?.items ?? []
  const totalCount = page?.total ?? 0

  const { data: stats } = usePlatformUsersStatsQuery(orgId)

  const selection = useTableSelection(members)

  // The 12 single-member actions (mutations, dialog state, handlers) live in
  // useMemberActions so the detail page's ⋮ menu can reach the same set without a
  // list (table state, filters, selection, bulk fan-out) in tow.
  const { isSelf, statusPendingId, rowHandlers, dialogs } = useMemberActions(
    orgId,
    currentUser?.id
  )

  // Bulk fan-out mutations stay list-only.
  const setStatus = useSetUserStatusMutation(orgId)
  const remove = useRemoveUserMutation(orgId)
  const [bulkPending, setBulkPending] = React.useState(false)

  const handleSelectStatus = React.useCallback(
    (status: MemberStatus | undefined) => {
      table.setFilter('status', status)
    },
    [table]
  )

  // ── Bulk actions (client-side fan-out; owner/self are skipped) ──
  const selectedMembers = React.useMemo(
    () => members.filter((m) => selection.selectedIds.has(m.id)),
    [members, selection.selectedIds]
  )

  const handleBulkSetStatus = React.useCallback(
    async (status: 'ACTIVE' | 'INACTIVE') => {
      const ids = selectedMembers
        .filter((m) => canChangeStatus(m, isSelf(m)))
        .map((m) => m.id)
      if (!ids.length) return
      setBulkPending(true)
      const res = await runBulk(ids, (id) =>
        setStatus.mutateAsync({ id, status })
      )
      setBulkPending(false)
      if (res.succeeded > 0)
        toast.success(
          t(
            status === 'ACTIVE'
              ? 'users.toast.bulkActivated'
              : 'users.toast.bulkDeactivated',
            { count: res.succeeded }
          )
        )
      if (res.failed > 0) toast.error(t('users.toast.statusFailed'))
      selection.clear()
    },
    [selectedMembers, isSelf, setStatus, t, selection]
  )

  const handleBulkRemove = React.useCallback(async () => {
    const ids = selectedMembers
      .filter((m) => !m.is_owner && !isSelf(m))
      .map((m) => m.id)
    if (!ids.length) return
    const ok = await confirm({
      title: t('users.bulkRemoveDialog.title', { count: ids.length }),
      description: t('users.bulkRemoveDialog.description'),
      confirmText: t('users.bulkRemoveDialog.confirm'),
      cancelText: t('users.cancel'),
      confirmVariant: 'destructive',
    })
    if (!ok) return
    setBulkPending(true)
    const res = await runBulk(ids, (id) => remove.mutateAsync(id))
    setBulkPending(false)
    if (res.succeeded > 0)
      toast.success(t('users.toast.bulkRemoved', { count: res.succeeded }))
    if (res.failed > 0) toast.error(t('users.toast.removeFailed'))
    selection.clear()
  }, [selectedMembers, isSelf, remove, t, selection])

  const handleBulkExport = React.useCallback(() => {
    if (!selectedMembers.length) {
      toast.error(t('users.toast.exportEmpty'))
      return
    }
    try {
      exportUsersCsv(selectedMembers)
      toast.success(
        t('users.toast.exportSuccess', { count: selectedMembers.length })
      )
    } catch {
      toast.error(t('users.toast.exportFailed'))
    }
  }, [selectedMembers, t])

  return {
    t,
    canManage,
    currentUserId: currentUser?.id,
    table,
    statusFilter,
    hasActiveFilters: table.hasActiveFilters,
    clearFilters: table.clearFilters,
    roleFilter,
    roles,
    members,
    totalCount,
    isLoading,
    stats,
    selection,
    statusPendingId,
    bulkPending,
    rowHandlers,
    handleSelectStatus,
    handleBulkSetStatus,
    handleBulkRemove,
    handleBulkExport,
    dialogs,
  }
}

export type UserListController = ReturnType<typeof useUserListController>
