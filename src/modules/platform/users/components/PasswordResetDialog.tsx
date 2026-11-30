import type { TFunction } from 'i18next'
import { Check, Clock, Copy, KeyRound, ShieldAlert } from 'lucide-react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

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

import type { PasswordResetIssuedResponse, PlatformMember } from '../api/types'

export type PasswordResetDialogProps = {
  member: PlatformMember | null
  result: PasswordResetIssuedResponse | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Three outcomes of one request: emailed AND shown (someone this admin manages, with an
 * email), shown only (managed, no email — the link is the only way to reach them), or
 * emailed only (`reset_url: null` — not this admin's to manage, so it went to their inbox).
 */
function resetDescription(
  t: TFunction,
  member: PlatformMember | null,
  result: PasswordResetIssuedResponse | null
): string {
  if (!member || !result) return ''
  if (!result.reset_url)
    return t('users.signIn.reset.emailOnly', { email: member.email ?? '' })
  if (result.emailed)
    return t('users.passwordResetDialog.description', {
      email: member.email ?? '',
    })
  return t('users.signIn.reset.linkOnly', { name: userLabel(member) })
}

export function PasswordResetDialog({
  member,
  result,
  open,
  onOpenChange,
}: PasswordResetDialogProps) {
  const { t } = useTranslation()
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

  const resetUrl = result?.reset_url ?? null

  const copy = async () => {
    if (!resetUrl) return
    try {
      await navigator.clipboard.writeText(resetUrl)
      setCopied(true)
      toast.success(t('users.toast.linkCopied'))
    } catch {
      toast.error(t('users.toast.copyFailed'))
    }
  }

  // Two flat keys rather than i18next plurals: the bundle-parity test compares literal
  // key sets across locales whose CLDR plural categories differ.
  const minutes = result ? Math.round(result.expires_in / 60) : 0
  const expiryLabel =
    minutes >= 60
      ? t('users.passwordResetDialog.expiresInHours', {
          hours: Math.floor(minutes / 60),
        })
      : t('users.passwordResetDialog.expiresIn', { minutes })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <span className="icon-tile mb-1 size-10" aria-hidden>
            <KeyRound className="size-5" />
          </span>
          <DialogTitle>
            {result && !resetUrl
              ? t('users.signIn.reset.emailedTitle')
              : t('users.passwordResetDialog.title')}
          </DialogTitle>
          <DialogDescription>
            {resetDescription(t, member, result)}
          </DialogDescription>
        </DialogHeader>

        {resetUrl ? (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-sm">
                  {t('users.passwordResetDialog.linkLabel')}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border bg-muted/40 px-2 py-0.5 text-[11px] text-muted-foreground">
                  <Clock className="size-3" />
                  {expiryLabel}
                </span>
              </div>
              <Input
                readOnly
                value={resetUrl}
                // Long signed URL: one click selects the whole thing for manual copy.
                onFocus={(e) => e.currentTarget.select()}
                className="font-mono text-xs"
                aria-label={t('users.passwordResetDialog.linkLabel')}
              />
              <Button variant="outline" onClick={copy} className="w-full">
                {copied ? (
                  <Check className="size-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="size-4" />
                )}
                {copied
                  ? t('users.passwordResetDialog.copied')
                  : t('users.passwordResetDialog.copy')}
              </Button>
            </div>

            <p className="flex items-start gap-2 rounded-md border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-amber-700 text-xs dark:text-amber-300">
              <ShieldAlert className="mt-px size-3.5 shrink-0" />
              {t('users.passwordResetDialog.warning')}
            </p>
          </>
        ) : null}

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>
            {t('users.passwordResetDialog.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
