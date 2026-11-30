import { Check, Clock, Copy, Link2, MailCheck, ShieldAlert } from 'lucide-react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useFormatDate } from '@/core/utils/date'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'
import { userLabel } from '@/shared/lib/user-label'

import type { InviteIssuedResponse, PlatformMember } from '../api/types'

export type InviteLinkDialogProps = {
  member: PlatformMember | null
  result: InviteIssuedResponse | null
  /** Whether this issue asked for an email — `invite_emailed: false` only reads as a
   *  delivery failure when one was actually attempted. */
  emailRequested: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function InviteLinkDialog({
  member,
  result,
  emailRequested,
  open,
  onOpenChange,
}: InviteLinkDialogProps) {
  const { t } = useTranslation()
  const formatDate = useFormatDate()
  const [copied, setCopied] = React.useState(false)

  // The dialog is reused for the next member, so the copied state must not survive.
  React.useEffect(() => {
    if (!open) setCopied(false)
  }, [open])

  React.useEffect(() => {
    if (!copied) return
    const id = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(id)
  }, [copied])

  const copy = async () => {
    if (!result?.invite_url) return
    try {
      await navigator.clipboard.writeText(result.invite_url)
      setCopied(true)
      toast.success(t('users.toast.inviteLinkCopied'))
    } catch {
      toast.error(t('users.toast.copyFailed'))
    }
  }

  const email = member?.email ?? ''

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <span className="icon-tile mb-1 size-10" aria-hidden>
            <Link2 className="size-5" />
          </span>
          <DialogTitle>{t('users.inviteLinkDialog.title')}</DialogTitle>
          <DialogDescription>
            {member
              ? t('users.inviteLinkDialog.description', {
                  name: userLabel(member),
                })
              : ''}
          </DialogDescription>
        </DialogHeader>

        {emailRequested && email ? (
          result?.invite_emailed ? (
            <p className="flex items-start gap-2 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-emerald-700 text-xs dark:text-emerald-300">
              <MailCheck className="mt-px size-3.5 shrink-0" />
              {t('users.inviteLinkDialog.emailedTo', { email })}
            </p>
          ) : (
            <p className="flex items-start gap-2 rounded-md border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-amber-700 text-xs dark:text-amber-300">
              <ShieldAlert className="mt-px size-3.5 shrink-0" />
              {t('users.inviteLinkDialog.emailFailed')}
            </p>
          )
        ) : null}

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-sm">
              {t('users.inviteLinkDialog.linkLabel')}
            </span>
            {result?.invitation_expires_at ? (
              <span className="inline-flex items-center gap-1 rounded-full border bg-muted/40 px-2 py-0.5 text-[11px] text-muted-foreground">
                <Clock className="size-3" />
                {t('users.inviteLinkDialog.expiresOn', {
                  date: formatDate(result.invitation_expires_at),
                })}
              </span>
            ) : null}
          </div>
          <Input
            readOnly
            value={result?.invite_url ?? ''}
            // Long tokenised URL: one click selects the whole thing for manual copy.
            onFocus={(e) => e.currentTarget.select()}
            className="font-mono text-xs"
            aria-label={t('users.inviteLinkDialog.linkLabel')}
          />
          <Button
            variant="outline"
            onClick={copy}
            className="w-full"
            disabled={!result?.invite_url}
          >
            {copied ? (
              <Check className="size-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="size-4" />
            )}
            {copied
              ? t('users.inviteLinkDialog.copied')
              : t('users.inviteLinkDialog.copy')}
          </Button>
        </div>

        <p className="flex items-start gap-2 rounded-md border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-amber-700 text-xs dark:text-amber-300">
          <ShieldAlert className="mt-px size-3.5 shrink-0" />
          {t('users.inviteLinkDialog.warning')}
        </p>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>
            {t('users.inviteLinkDialog.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
