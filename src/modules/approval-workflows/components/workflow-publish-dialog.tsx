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

/** "ເຜີຍແຜ່ vN ບໍ?" with the type, stage count and total days. */
export function WorkflowPublishDialog({
  open,
  version,
  typeName,
  stages,
  days,
  busy,
  onCancel,
  onConfirm,
}: {
  open: boolean
  version: number
  typeName: string
  stages: number
  days: number
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvalWorkflows.publishDlg',
  })
  const facts = [
    [k('type'), typeName],
    [k('stages'), String(stages)],
    [k('days'), k('daysValue', { count: days })],
  ] as const
  return (
    <AlertDialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{k('title', { version })}</AlertDialogTitle>
          <AlertDialogDescription>{k('text')}</AlertDialogDescription>
        </AlertDialogHeader>
        <dl className="m-0 grid grid-cols-3 gap-2 rounded-lg border bg-muted/40 p-3 text-sm">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted-foreground text-xs">{label}</dt>
              <dd className="m-0 font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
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
