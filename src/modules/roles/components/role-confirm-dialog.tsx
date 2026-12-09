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
import type { Role } from '../model/types'

export type RoleConfirm = { kind: 'delete' | 'toggle'; role: Role }

/** The design's two confirmations: delete a role, or (de)activate it. */
export function RoleConfirmDialog({
  confirm,
  busy,
  onCancel,
  onConfirm,
}: {
  confirm: RoleConfirm | null
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.roles.dialog',
  })
  const role = confirm?.role
  const kind =
    confirm?.kind === 'delete'
      ? 'delete'
      : role?.is_active
        ? 'deactivate'
        : 'activate'
  const danger = kind !== 'activate'
  const vars = { name: role?.name ?? '', n: role?.member_count ?? 0 }
  return (
    <AlertDialog open={Boolean(confirm)} onOpenChange={(o) => !o && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{k(`${kind}.title`, vars)}</AlertDialogTitle>
          <AlertDialogDescription>
            {k(`${kind}.text`, vars)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{k('cancel')}</AlertDialogCancel>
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
            {k(`${kind}.action`)}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
