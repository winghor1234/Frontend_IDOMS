import { useTranslation } from 'react-i18next'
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
import type { GeoArea } from '../model/types'

/** Design delete dialog: "ລຶບ “X” ຖາວອນ?" — only ever opened for an unused area. */
export function DeleteAreaDialog({
  area,
  busy,
  onCancel,
  onConfirm,
}: {
  area: GeoArea | null
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.geo' })
  return (
    <AlertDialog
      open={Boolean(area)}
      onOpenChange={(open) => !open && onCancel()}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {k('deleteTitle', { name: area?.name_lo ?? '' })}
          </AlertDialogTitle>
          <AlertDialogDescription>{k('deleteText')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{k('form.cancel')}</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            className="bg-destructive text-white hover:bg-destructive/90"
            onClick={(e) => {
              e.preventDefault()
              onConfirm()
            }}
          >
            {k('delete')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
