import {
  Download,
  FilterX,
  Power,
  PowerOff,
  Trash2,
  Users as UsersIcon,
} from 'lucide-react'

import { SearchInput } from '@/shared/components/form/search-input'
import { EmptyState } from '@/shared/components/states/empty-state'
import { Button } from '@/shared/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import type { BulkAction } from '@/shared/table/table-bulk-action-bar'
import { TableBulkActionBar } from '@/shared/table/table-bulk-action-bar'
import { TableToolbar } from '@/shared/table/table-toolbar'

import { MemberActionDialogs } from '../components/MemberActionDialogs'
import { UserTable } from '../components/table/UserTable'
import type { UserListController } from './useUserListController'

export function UsersListContent({ c }: { c: UserListController }) {
  const { t } = c
  const showEmpty = !c.isLoading && c.members.length === 0

  const bulkActions: BulkAction[] = [
    {
      label: t('users.bulk.activate'),
      icon: Power,
      onClick: () => c.handleBulkSetStatus('ACTIVE'),
      disabled: c.bulkPending,
    },
    {
      label: t('users.bulk.deactivate'),
      icon: PowerOff,
      onClick: () => c.handleBulkSetStatus('INACTIVE'),
      disabled: c.bulkPending,
    },
    {
      label: t('users.bulk.exportCsv'),
      icon: Download,
      onClick: c.handleBulkExport,
      disabled: c.bulkPending,
    },
    {
      label: t('users.bulk.remove'),
      icon: Trash2,
      variant: 'destructive',
      onClick: c.handleBulkRemove,
      disabled: c.bulkPending,
    },
  ]

  return (
    <div className="space-y-3">
      <TableToolbar
        left={
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <SearchInput
              value={c.table.searchInput}
              onChange={c.table.setSearchInput}
              placeholder={t('users.filters.search')}
            />
            <Select
              value={c.roleFilter ?? 'all'}
              onValueChange={(v) =>
                c.table.setFilter('role_id', v === 'all' ? undefined : v)
              }
            >
              <SelectTrigger className="h-9 w-44">
                <SelectValue placeholder={t('users.filters.allRoles')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {t('users.filters.allRoles')}
                </SelectItem>
                {c.roles.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
        right={
          c.hasActiveFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={c.clearFilters}
            >
              <FilterX className="mr-1.5 h-3.5 w-3.5" />
              {t('users.filters.clear')}
            </Button>
          ) : null
        }
      />

      {showEmpty ? (
        <EmptyState
          icon={<UsersIcon className="h-10 w-10" />}
          title={
            c.statusFilter === 'PENDING'
              ? t('users.empty.pendingTitle')
              : c.statusFilter === 'INACTIVE' || c.statusFilter === 'SUSPENDED'
                ? t('users.empty.inactiveTitle')
                : t('users.empty.noMatchTitle')
          }
          description={
            c.hasActiveFilters
              ? t('users.empty.otherDesc')
              : t('users.empty.membersDesc')
          }
        />
      ) : (
        <UserTable
          members={c.members}
          isLoading={c.isLoading}
          totalCount={c.totalCount}
          pageIndex={c.table.pageIndex}
          pageSize={c.table.pageSize}
          onPaginationChange={c.table.onPaginationChange}
          canManage={c.canManage}
          currentUserId={c.currentUserId}
          selection={c.selection}
          statusPendingId={c.statusPendingId}
          handlers={c.rowHandlers}
          noDataMessage={t('users.empty.noMatchTitle')}
        />
      )}

      {c.canManage && (
        <TableBulkActionBar
          selectedCount={c.selection.selectedCount}
          totalCount={c.totalCount}
          actions={bulkActions}
          onClearSelection={c.selection.clear}
        />
      )}

      <MemberActionDialogs dialogs={c.dialogs} />
    </div>
  )
}
