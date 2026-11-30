import { RectangleEllipsis, ShieldAlert } from 'lucide-react'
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
import { userLabel } from '@/shared/lib/user-label'

import type { PlatformMember, SetPasswordInput } from '../api/types'
import { CopyableField } from './CopyableField'
import { SetPasswordForm, type SetPasswordOutcome } from './SetPasswordForm'

export type SetPasswordDialogProps = {
  member: PlatformMember | null
  open: boolean
  onOpenChange: (open: boolean) => void
  isPending: boolean
  /** Resolves once the password is set; rejects with the API error the form explains. */
  onConfirm: (member: PlatformMember, input: SetPasswordInput) => Promise<void>
}

/**
 * "Set password" — the way back in for a member with no email who forgot theirs (offered only
 * where the managed-account rule allows; see `signInActions`). Saving signs them out on every
 * device. The new password is then shown this once so the admin can hand it over — the
 * server never returns it, and it is dropped from memory when the dialog closes.
 */
export function SetPasswordDialog({
  member,
  open,
  onOpenChange,
  isPending,
  onConfirm,
}: SetPasswordDialogProps) {
  const { t } = useTranslation()
  const [done, setDone] = React.useState<SetPasswordOutcome | null>(null)

  React.useEffect(() => {
    if (!open) setDone(null)
  }, [open])

  const name = member ? userLabel(member) : ''

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <span className="icon-tile mb-1 size-10" aria-hidden>
            <RectangleEllipsis className="size-5" />
          </span>
          <DialogTitle>
            {done
              ? t('users.signIn.setPassword.doneTitle')
              : t('users.signIn.setPassword.title')}
          </DialogTitle>
          <DialogDescription>
            {member
              ? done
                ? t('users.signIn.setPassword.doneDescription', { name })
                : t('users.signIn.setPassword.description', { name })
              : ''}
          </DialogDescription>
        </DialogHeader>

        {member && !done ? (
          <SetPasswordForm
            key={member.id}
            member={member}
            isPending={isPending}
            onConfirm={onConfirm}
            onCancel={() => onOpenChange(false)}
            onDone={setDone}
          />
        ) : null}

        {member && done ? (
          <>
            <CopyableField
              label={t('users.signIn.success.password')}
              value={done.password}
            />
            <p className="flex items-start gap-2 rounded-md border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-amber-700 text-xs dark:text-amber-300">
              <ShieldAlert className="mt-px size-3.5 shrink-0" />
              <span>
                {t('users.signIn.success.passwordOnce')}
                {done.mustChange
                  ? ` ${t('users.signIn.success.mustChangeNote')}`
                  : ''}
              </span>
            </p>
            <DialogFooter>
              <Button onClick={() => onOpenChange(false)}>
                {t('users.create.done')}
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
