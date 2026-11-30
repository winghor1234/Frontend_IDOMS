import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import type { TrashResource } from './types'
import { useTrashPurge } from './use-trash-queries'

export interface TrashPurgeDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  resource: TrashResource
  /** The rows being destroyed. One entry for a row action, many for a bulk action. */
  targets: { id: string; label: string }[]
  onPurged?: () => void
}

/**
 * Confirmation for permanent delete. Typing DELETE guards against a misclick; the backend's
 * `modules.permanent_delete` permission guards against the wrong PERSON doing it.
 *
 * The confirmation word is a fixed literal rather than the record's name because this dialog
 * also handles bulk — there is no single name to type when twenty rows are selected, and
 * making the single-row case behave differently from the bulk case is a worse trade than
 * asking for one consistent word.
 */
export function TrashPurgeDialog({
  open,
  onOpenChange,
  resource,
  targets,
  onPurged,
}: TrashPurgeDialogProps) {
  const { t } = useTranslation()
  const purge = useTrashPurge()
  const [typed, setTyped] = React.useState('')
  const [submitting, setSubmitting] = React.useState(false)

  const confirmWord = t('trash.purge.confirmWord')
  const count = targets.length
  const canSubmit = typed.trim() === confirmWord && !submitting

  // Reopening the dialog for a different row must not inherit the previous attempt's typing —
  // a pre-filled DELETE would turn the second confirmation into a single click.
  React.useEffect(() => {
    if (open) setTyped('')
  }, [open])

  async function handleConfirm() {
    setSubmitting(true)
    try {
      const result = await purge.mutateAsync({
        resource,
        ids: targets.map((row) => row.id),
      })
      toast.success(t('trash.purge.success', { count: result.purged }))
      onPurged?.()
      onOpenChange(false)
    } catch (error) {
      toast.error(t('trash.purge.failed'), {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t('trash.purge.title', { count })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t('trash.purge.description')}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {count <= 5 && (
          <ul className="max-h-32 overflow-y-auto rounded-md border bg-muted/40 px-3 py-2 text-sm">
            {targets.map((row) => (
              <li key={row.id} className="truncate">
                {row.label}
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-col gap-3 py-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="trash-purge-confirm">
              {t('trash.purge.confirmLabel', { word: confirmWord })}
            </Label>
            <Input
              id="trash-purge-confirm"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              autoFocus
            />
          </div>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={submitting}>
            {t('trash.purge.cancel')}
          </AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={!canSubmit}
            onClick={handleConfirm}
          >
            {submitting ? t('trash.purge.submitting') : t('trash.purge.submit')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
