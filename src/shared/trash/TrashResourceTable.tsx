import { RotateCcwIcon, Trash2Icon } from 'lucide-react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { EmptyState } from '@/shared/components/states/empty-state'
import { ErrorState } from '@/shared/components/states/error-state'
import { toErrorMessage } from '@/shared/lib/http/error'
import { DataTable } from '@/shared/table/data-table'
import { createSelectColumn } from '@/shared/table/select-column'
import { TableBulkActionBar } from '@/shared/table/table-bulk-action-bar'
import { TableSearch } from '@/shared/table/table-search'
import { useTableSelection } from '@/shared/table/use-table-selection'
import { TrashPurgeDialog } from './TrashPurgeDialog'
import { trashColumns } from './trash-columns'
import type { TrashResource, TrashRestoreResult, TrashRow } from './types'
import { useResourceName } from './use-resource-name'
import { useTrashListQuery, useTrashRestore } from './use-trash-queries'

const DEFAULT_PAGE_SIZE = 20
// Narrower than the app-wide range: Trash is a recovery/triage view, not a browse-at-scale
// one, so 200 rows of soft-deleted records isn't a size anyone needs here.
const TRASH_PAGE_SIZE_OPTIONS = [10, 20, 50, 100]

/**
 * Everything below the page header: search, the table, bulk actions and the purge dialog.
 *
 * Split out of `TrashPage` so the Trash Center can render the same table under its own header
 * and resource rail. Both surfaces then behave identically — a rail that restored rows through
 * a second implementation would be a second set of bugs.
 *
 * Permissions are checked here as well as on the route, because the two answer different
 * questions: the route decides whether you may open the page at all, these decide whether the
 * Restore and Delete-forever affordances are worth rendering. A button that always 403s is
 * worse than no button.
 */
export function TrashResourceTable({ resource }: { resource: TrashResource }) {
  const { t, i18n } = useTranslation()
  const canRestore = useCan('modules.restore')
  const canPurge = useCan('modules.permanent_delete')

  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(DEFAULT_PAGE_SIZE)
  const [search, setSearch] = React.useState('')
  const [purgeTargets, setPurgeTargets] = React.useState<TrashRow[]>([])

  // NOTE: page/search/purge state is per-resource. The Trash Center passes `key={resource}` so
  // switching tabs remounts this and resets all four — carrying page 4 and a stale search into
  // a resource with six rows would show an empty page that reads as an empty trash.
  const { rows, total, isLoading, error } = useTrashListQuery({
    resource,
    page,
    limit: pageSize,
    search: search || undefined,
    // Closest to being purged first: this page exists to catch things before they are gone
    // for good, so the urgent rows belong at the top rather than the most recent ones.
    order: 'asc',
  })
  const restore = useTrashRestore()
  const selection = useTableSelection(rows)

  const resourceName = useResourceName(resource).other

  /**
   * Report a restore honestly. A bulk restore is routinely part-success — the backend returns
   * exactly which rows were blocked and by which live record, so those get their own message
   * naming both instead of being folded into a count the user cannot act on.
   */
  const reportRestore = React.useCallback(
    (result: TrashRestoreResult) => {
      if (result.restored > 0) {
        toast.success(t('trash.restore.success', { count: result.restored }))
      } else if (result.conflicts.length === 0) {
        toast.info(t('trash.restore.none'))
      }
      for (const conflict of result.conflicts) {
        toast.error(t('trash.restore.conflictTitle', { count: 1 }), {
          description: t('trash.restore.conflictDetail', {
            label: conflict.label,
            field: conflict.field.replace(/_/g, ' '),
            liveLabel: conflict.live_label,
          }),
          duration: 10_000,
        })
      }
    },
    [t]
  )

  const handleRestore = React.useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return
      try {
        reportRestore(await restore.mutateAsync({ resource, ids }))
        selection.clear()
      } catch (e) {
        toast.error(t('trash.restore.failed'), {
          description: e instanceof Error ? e.message : undefined,
        })
      }
    },
    [restore, resource, reportRestore, selection, t]
  )

  const columns = React.useMemo(() => {
    const base = trashColumns({
      t,
      locale: i18n.language,
      onRestore: (row) => void handleRestore([row.id]),
      onPurge: (row) => setPurgeTargets([row]),
      canRestore,
      canPurge,
    })
    // Explicit type argument: without it TS infers the select column's row type from the
    // helper's `{ id: string }` constraint rather than from `selection`, and the two column
    // arrays then refuse to concatenate.
    return canRestore || canPurge
      ? [createSelectColumn<TrashRow>(selection, resourceName), ...base]
      : base
  }, [
    t,
    i18n.language,
    handleRestore,
    canRestore,
    canPurge,
    selection,
    resourceName,
  ])

  const selectedRows = React.useMemo(
    () => rows.filter((r) => selection.isSelected(r.id)),
    [rows, selection]
  )

  if (error) {
    // `String(error)` on a raw API error object printed "[object Object]" instead
    // of the backend's actual reason — route through the same ApiError-aware
    // extraction every other error surface uses.
    return <ErrorState message={toErrorMessage(error)} />
  }

  const isEmpty = !isLoading && rows.length === 0

  return (
    <div className="flex flex-col gap-4">
      <TableSearch
        value={search}
        onChange={(next) => {
          setSearch(next)
          // A filtered result set renumbers the pages, so staying on page 4 would land the
          // user on an empty page that looks like an empty trash.
          setPage(1)
        }}
        placeholder={t('trash.search')}
        className="max-w-sm"
      />

      {isEmpty ? (
        <EmptyState
          icon={<Trash2Icon className="size-8" />}
          title={search ? t('trash.empty.searchTitle') : t('trash.empty.title')}
          description={
            search
              ? t('trash.empty.searchDescription', { query: search })
              : t('trash.empty.description')
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          totalCount={total}
          isLoading={isLoading}
          pageSize={pageSize}
          pageIndex={page - 1}
          pageSizeOptions={TRASH_PAGE_SIZE_OPTIONS}
          onPaginationChange={(p) => {
            if (p.pageSize !== pageSize) {
              setPageSize(p.pageSize)
              setPage(1)
            } else {
              setPage(p.pageIndex + 1)
            }
          }}
          keyExtractor={(row) => row.id}
          enableSorting={false}
        />
      )}

      <TableBulkActionBar
        selectedCount={selection.selectedIds.size}
        totalCount={total}
        onClearSelection={() => selection.clear()}
        actions={[
          ...(canRestore
            ? [
                {
                  label: t('trash.actions.restoreSelected', {
                    count: selection.selectedIds.size,
                  }),
                  icon: RotateCcwIcon,
                  onClick: () => void handleRestore([...selection.selectedIds]),
                },
              ]
            : []),
          ...(canPurge
            ? [
                {
                  label: t('trash.actions.deleteSelected', {
                    count: selection.selectedIds.size,
                  }),
                  icon: Trash2Icon,
                  variant: 'destructive' as const,
                  onClick: () => setPurgeTargets(selectedRows),
                },
              ]
            : []),
        ]}
      />

      <TrashPurgeDialog
        open={purgeTargets.length > 0}
        onOpenChange={(open) => {
          if (!open) setPurgeTargets([])
        }}
        resource={resource}
        targets={purgeTargets}
        onPurged={() => {
          setPurgeTargets([])
          selection.clear()
        }}
      />
    </div>
  )
}
