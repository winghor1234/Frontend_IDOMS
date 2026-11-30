import type { ColumnDef } from '@tanstack/react-table'
import type { TFunction } from 'i18next'
import { RotateCcwIcon, Trash2Icon } from 'lucide-react'

import { cn } from '@/core/utils/cn'
import { RowActions } from '@/shared/table/row-actions'
import type { TrashRow } from './types'

/**
 * Days from now until `purgeAfter`, rounded UP.
 *
 * Whole days, not hours: "auto-deletes in 1 day" is a promise about a date, and rounding down
 * would show "in 0 days" for something that still has most of a day left. Exported because the
 * amber threshold is the only thing standing between a user and a silent data loss they were
 * warned about — it deserves a test that does not need a rendered table.
 */
export function daysUntilPurge(purgeAfter: string, now = new Date()): number {
  const then = new Date(purgeAfter).getTime()
  if (Number.isNaN(then)) return Number.POSITIVE_INFINITY
  const days = Math.ceil((then - now.getTime()) / 86_400_000)
  // `Math.ceil` of a small negative yields -0, which every comparison here treats as 0 but
  // which `Object.is` (and therefore any equality assertion) reports as a different value.
  return days === 0 ? 0 : days
}

/** Under a week left is worth noticing; past due means the next purge takes it. */
const URGENT_DAYS = 7

function AutoDeleteCell({ row, t }: { row: TrashRow; t: TFunction }) {
  const days = daysUntilPurge(row.purge_after)
  const label =
    days <= 0
      ? t('trash.autoDelete.overdue')
      : days === 1
        ? t('trash.autoDelete.today')
        : t('trash.autoDelete.inDays', { count: days })

  return (
    <span
      className={cn(
        'text-sm',
        days <= URGENT_DAYS
          ? 'font-medium text-amber-600'
          : 'text-muted-foreground'
      )}
    >
      {label}
    </span>
  )
}

/**
 * Columns for the shared Trash table. Resource-independent by construction: the backend
 * normalises every model down to `label` / `sublabel` before it gets here, so one column set
 * serves currencies, branches, roles and everything else.
 */
export function trashColumns(opts: {
  t: TFunction
  locale: string
  onRestore: (row: TrashRow) => void
  onPurge: (row: TrashRow) => void
  canRestore: boolean
  canPurge: boolean
}): ColumnDef<TrashRow, unknown>[] {
  const { t, locale, onRestore, onPurge, canRestore, canPurge } = opts

  const formatDate = (iso: string) => {
    const d = new Date(iso)
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString(locale)
  }

  return [
    {
      id: 'label',
      accessorKey: 'label',
      header: t('trash.columns.name'),
      cell: ({ row }) => (
        <span className="font-medium">{row.original.label}</span>
      ),
    },
    {
      id: 'sublabel',
      accessorKey: 'sublabel',
      header: t('trash.columns.details'),
      cell: ({ row }) => (
        <span className="text-muted-foreground text-sm">
          {row.original.sublabel ?? '—'}
        </span>
      ),
    },
    {
      id: 'deleted_at',
      accessorKey: 'deleted_at',
      header: t('trash.columns.deletedAt'),
      cell: ({ row }) => (
        <span className="text-muted-foreground text-sm">
          {formatDate(row.original.deleted_at)}
        </span>
      ),
    },
    {
      id: 'deleted_by',
      accessorKey: 'deleted_by_name',
      header: t('trash.columns.deletedBy'),
      cell: ({ row }) => (
        // Rows deleted before Trash shipped carry no actor at all — "Unknown" is honest,
        // whereas a blank cell reads as a rendering bug.
        <span className="text-muted-foreground text-sm">
          {row.original.deleted_by_name ?? t('trash.unknownActor')}
        </span>
      ),
    },
    {
      id: 'purge_after',
      accessorKey: 'purge_after',
      header: t('trash.columns.autoDelete'),
      cell: ({ row }) => <AutoDeleteCell row={row.original} t={t} />,
    },
    {
      id: 'actions',
      header: '',
      size: 200,
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <RowActions
          actions={[
            ...(canRestore
              ? [
                  {
                    label: t('trash.actions.restore'),
                    icon: RotateCcwIcon,
                    onClick: () => onRestore(row.original),
                  },
                ]
              : []),
            ...(canPurge
              ? [
                  {
                    label: t('trash.actions.deleteForever'),
                    icon: Trash2Icon,
                    variant: 'destructive' as const,
                    onClick: () => onPurge(row.original),
                  },
                ]
              : []),
          ]}
        />
      ),
    },
  ]
}
