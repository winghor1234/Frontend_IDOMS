import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useFirstApprovers } from '@/modules/approvals/hooks/use-first-approvers'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import type { ProjectDetail } from '../model/types'

/** Who decides a registration first, as the published workflow (or built-in chain) says. */
export const useRegisterApprovers = (enabled = true) =>
  useFirstApprovers('PROJECT_REGISTER', enabled)

/** "ສົ່ງຂໍອະນຸມັດການຂຶ້ນທະບຽນ" — confirm with the business, its TIN, the approver and the SLA. */
export function SubmitDialog({
  p,
  open,
  busy,
  onCancel,
  onConfirm,
}: {
  p: ProjectDetail
  open: boolean
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.submit',
  })
  const { who, days } = useRegisterApprovers(open)
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{k('title')}</DialogTitle>
        </DialogHeader>
        <dl className="m-0 grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border">
          {[
            [k('business'), p.company.name],
            [t('modules.common.tin'), p.company.tin],
            [k('approver'), who],
            [k('deadline'), days],
          ].map(([label, value]) => (
            <div key={label} className="bg-card px-4 py-2.5">
              <dt className="text-muted-foreground text-xs">{label}</dt>
              <dd className="m-0 font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={onCancel}>
            {t('modules.common.cancel')}
          </Button>
          <Button disabled={busy} onClick={onConfirm}>
            {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
            {k('send')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
