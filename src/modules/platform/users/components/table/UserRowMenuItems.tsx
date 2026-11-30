import {
  AtSign,
  CircleSlash,
  Clipboard,
  KeyRound,
  Link2,
  Mail,
  Power,
  PowerOff,
  RectangleEllipsis,
  RotateCcw,
  Send,
  ShieldOff,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { DropdownMenuItem } from '@/shared/components/ui/dropdown-menu'

import type { PlatformMember } from '../../api/types'
import type { SignInActions } from '../../model/sign-in-actions'
import { canChangeStatus, memberDisplayStatus } from '../../model/status-meta'

export type UserRowActionsHandlers = {
  onOpenProfile: (id: string) => void
  onEdit: (id: string) => void
  onCopyEmail: (member: PlatformMember) => void
  onCopyUsername: (member: PlatformMember) => void
  onCopyId: (member: PlatformMember) => void
  onCopyInviteLink: (member: PlatformMember) => void
  onResendInvite: (member: PlatformMember) => void
  onChangeRole: (member: PlatformMember) => void
  onSetStatus: (member: PlatformMember, status: 'ACTIVE' | 'INACTIVE') => void
  onSuspend: (member: PlatformMember) => void
  onResetMfa: (member: PlatformMember) => void
  /** "Send password reset" for someone with an email, "Copy reset link" for someone without. */
  onSendPasswordReset: (member: PlatformMember) => void
  onSetPassword: (member: PlatformMember) => void
  onRemove: (member: PlatformMember) => void
}

const ICON = 'mr-2 h-3.5 w-3.5'

type GroupProps = {
  member: PlatformMember
  actions: SignInActions
  handlers: UserRowActionsHandlers
}

/** Copy the member's sign-in IDs — only the ones they actually have — and their id. */
export function CopyIdentityItems({ member, actions, handlers }: GroupProps) {
  const { t } = useTranslation()
  return (
    <>
      {actions.copyEmail && (
        <DropdownMenuItem onClick={() => handlers.onCopyEmail(member)}>
          <Mail className={ICON} />
          {t('users.rowActions.copyEmail')}
        </DropdownMenuItem>
      )}
      {actions.copyUsername && (
        <DropdownMenuItem onClick={() => handlers.onCopyUsername(member)}>
          <AtSign className={ICON} />
          {t('users.signIn.actions.copyUsername')}
        </DropdownMenuItem>
      )}
      <DropdownMenuItem onClick={() => handlers.onCopyId(member)}>
        <Clipboard className={ICON} />
        {t('users.rowActions.copyId')}
      </DropdownMenuItem>
    </>
  )
}

export function InviteItems({ member, actions, handlers }: GroupProps) {
  const { t } = useTranslation()
  return (
    <>
      {/* Issues a fresh link without emailing — for sharing over chat. */}
      {actions.copyInviteLink && (
        <DropdownMenuItem onClick={() => handlers.onCopyInviteLink(member)}>
          <Link2 className={ICON} />
          {t('users.rowActions.copyInviteLink')}
        </DropdownMenuItem>
      )}
      {actions.resendInvite && (
        <DropdownMenuItem onClick={() => handlers.onResendInvite(member)}>
          <Send className={ICON} />
          {t('users.rowActions.resendInvite')}
        </DropdownMenuItem>
      )}
    </>
  )
}

export function StatusItems({
  member,
  isSelf,
  statusPending,
  handlers,
}: {
  member: PlatformMember
  isSelf: boolean
  statusPending: boolean
  handlers: UserRowActionsHandlers
}) {
  const { t } = useTranslation()
  if (!canChangeStatus(member, isSelf)) return null
  const display = memberDisplayStatus(member)

  if (display === 'SUSPENDED') {
    return (
      <DropdownMenuItem
        disabled={statusPending}
        onClick={() => handlers.onSetStatus(member, 'ACTIVE')}
      >
        <RotateCcw className={ICON} />
        {t('users.rowActions.liftSuspension')}
      </DropdownMenuItem>
    )
  }
  const active = display === 'ACTIVE'
  return (
    <>
      <DropdownMenuItem
        disabled={statusPending}
        onClick={() =>
          handlers.onSetStatus(member, active ? 'INACTIVE' : 'ACTIVE')
        }
      >
        {active ? <PowerOff className={ICON} /> : <Power className={ICON} />}
        {active
          ? t('users.rowActions.setInactive')
          : t('users.rowActions.setActive')}
      </DropdownMenuItem>
      <DropdownMenuItem
        disabled={statusPending}
        onClick={() => handlers.onSuspend(member)}
        className="text-destructive focus:text-destructive"
      >
        <CircleSlash className={ICON} />
        {t('users.rowActions.suspend')}
      </DropdownMenuItem>
    </>
  )
}

/** Password and 2FA — offered only for an account this admin manages (see `signInActions`). */
export function CredentialItems({ member, actions, handlers }: GroupProps) {
  const { t } = useTranslation()
  return (
    <>
      {actions.resetMfa && (
        <DropdownMenuItem onClick={() => handlers.onResetMfa(member)}>
          <ShieldOff className={ICON} />
          {t('users.rowActions.resetMfa')}
        </DropdownMenuItem>
      )}
      {actions.passwordReset && (
        <DropdownMenuItem onClick={() => handlers.onSendPasswordReset(member)}>
          <KeyRound className={ICON} />
          {actions.passwordReset === 'email'
            ? t('users.rowActions.sendPasswordReset')
            : t('users.signIn.actions.copyResetLink')}
        </DropdownMenuItem>
      )}
      {actions.setPassword && (
        <DropdownMenuItem onClick={() => handlers.onSetPassword(member)}>
          <RectangleEllipsis className={ICON} />
          {t('users.signIn.actions.setPassword')}
        </DropdownMenuItem>
      )}
    </>
  )
}
