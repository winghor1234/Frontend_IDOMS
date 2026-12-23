import { Info, Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { kip, todayIso } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { usePaymentWrite } from '../api/queries'
import { matchOf } from '../model/finance.rules'
import type { Payment } from '../model/types'
import { ReceiptDoc } from './receipt-doc'

/** "ກວດໃບຮັບເງິນກ່ອນຢືນຢັນ": the receipt as it will be issued, and what verifying does. */
export function VerifyDialog({
  p,
  open,
  onClose,
  onVerified,
}: {
  p: Payment
  open: boolean
  onClose: () => void
  onVerified: (p: Payment) => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.finance' })
  const write = usePaymentWrite()
  // A prepayment covers several cycles: what is left over all of them.
  const remain = p.obligations.reduce((n, o) => n + matchOf(p, o).remain, 0)

  const confirm = () =>
    write.mutate(
      { kind: 'verify', id: p.id },
      {
        onSuccess: onVerified,
        onError: (e) =>
          toast.error(errorText(e, t('modules.common.loadError'))),
      }
    )

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => !v && !write.isPending && onClose()}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{k('verifyTitle')}</DialogTitle>
        </DialogHeader>
        <ReceiptDoc p={p} receiptNo={k('receipt.autoNo')} date={todayIso()} />
        <Banner tone={remain > 0 ? 'warn' : 'ok'} icon={Info}>
          {remain > 0
            ? k('verifyPartial', { amount: kip(remain) })
            : k('verifyCloses')}
        </Banner>
        <DialogFooter>
          <Button
            variant="outline"
            disabled={write.isPending}
            onClick={onClose}
          >
            {t('modules.common.cancel')}
          </Button>
          <Button disabled={write.isPending} onClick={confirm}>
            {write.isPending && (
              <Loader2 className="mr-2 size-4 animate-spin" />
            )}
            {remain > 0 ? k('verify') : k('verifyClose')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
