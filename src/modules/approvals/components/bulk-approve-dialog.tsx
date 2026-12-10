import { useTranslation } from 'react-i18next'
import { kip } from '@/modules/common/model/constants'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'
import type { ApprovalRequest } from '../model/types'

/** "ອະນຸມັດ N ລາຍການ ບໍ?" listing what will be approved. */
export function BulkApproveDialog({
  items,
  open,
  busy,
  onCancel,
  onConfirm,
}: {
  items: ApprovalRequest[]
  open: boolean
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvals.bulk',
  })
  return (
    <AlertDialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {k('title', { count: items.length })}
          </AlertDialogTitle>
          <AlertDialogDescription>{k('text')}</AlertDialogDescription>
        </AlertDialogHeader>
        <ul className="m-0 max-h-64 list-none divide-y overflow-auto rounded-lg border p-0 text-sm">
          {items.map((r) => (
            <li
              key={r.id}
              className="flex items-center justify-between gap-3 px-3 py-2"
            >
              <span className="min-w-0 truncate">
                {r.code ?? r.id} · {r.company ?? '—'}
              </span>
              <b className="shrink-0 tabular-nums">
                {r.amount ? kip(r.amount) : '—'}
              </b>
            </li>
          ))}
        </ul>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{k('cancel')}</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            onClick={(e) => {
              e.preventDefault()
              onConfirm()
            }}
          >
            {k('confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
