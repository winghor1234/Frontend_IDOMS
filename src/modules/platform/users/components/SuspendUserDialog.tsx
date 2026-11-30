import * as React from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Textarea } from '@/shared/components/ui/textarea'
import { userLabel } from '@/shared/lib/user-label'

import type { PlatformMember } from '../api/types'

const MIN_REASON = 3

export type SuspendUserDialogProps = {
  member: PlatformMember | null
  open: boolean
  onOpenChange: (open: boolean) => void
  isPending: boolean
  onConfirm: (member: PlatformMember, reason: string) => void
}

export function SuspendUserDialog({
  member,
  open,
  onOpenChange,
  isPending,
  onConfirm,
}: SuspendUserDialogProps) {
  const { t } = useTranslation()
  const [reason, setReason] = React.useState('')

  // Reset the field each time the dialog opens for a (possibly different) member.
  React.useEffect(() => {
    if (open) setReason('')
  }, [open])

  const trimmed = reason.trim()
  const valid = trimmed.length >= MIN_REASON

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('users.suspendDialog.title')}</DialogTitle>
          <DialogDescription>
            {member
              ? t('users.suspendDialog.description', {
                  name: userLabel(member),
                })
              : ''}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <label
            htmlFor="suspend-reason"
            className="font-medium text-sm text-foreground"
          >
            {t('users.suspendDialog.reasonLabel')}
          </label>
          <Textarea
            id="suspend-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t('users.suspendDialog.reasonPlaceholder')}
            rows={3}
            maxLength={500}
            autoFocus
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('users.cancel')}
          </Button>
          <Button
            variant="destructive"
            disabled={!valid || isPending}
            onClick={() => member && onConfirm(member, trimmed)}
          >
            {t('users.suspendDialog.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
