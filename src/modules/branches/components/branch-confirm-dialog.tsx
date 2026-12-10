import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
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
import type { Branch } from '../model/types'

export type BranchConfirm = {
  kind: 'main' | 'toggle' | 'delete'
  branch: Branch
}

/** The design's three confirmations: make main, (de)activate, delete. */
export function BranchConfirmDialog({
  confirm,
  busy,
  onCancel,
  onConfirm,
}: {
  confirm: BranchConfirm | null
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.branches',
  })
  const b = confirm?.branch
  const kind =
    confirm?.kind === 'toggle' ? (b?.is_active ? 'off' : 'on') : confirm?.kind
  const danger = kind === 'off' || kind === 'delete'
  const vars = {
    name: b?.name ?? '',
    members: b?.usage.members ?? 0,
    companies: b?.usage.companies ?? 0,
  }
  const action =
    kind === 'main'
      ? k('makeMain')
      : kind === 'delete'
        ? k('confirm.deleteBtn')
        : k(kind === 'off' ? 'deactivate' : 'activate')
  return (
    <AlertDialog open={Boolean(confirm)} onOpenChange={(o) => !o && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{k(`confirm.${kind}Title`, vars)}</AlertDialogTitle>
          <AlertDialogDescription>
            {k(`confirm.${kind}Text`, vars)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{k('confirm.cancel')}</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            className={cn(
              danger && 'bg-destructive text-white hover:bg-destructive/90'
            )}
            onClick={(e) => {
              e.preventDefault()
              onConfirm()
            }}
          >
            {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
