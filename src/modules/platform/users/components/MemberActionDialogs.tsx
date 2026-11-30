import { useTranslation } from 'react-i18next'

import { ConfirmDialog } from '@/shared/components/feedback/confirm-dialog'
import { userLabel } from '@/shared/lib/user-label'

import type { MemberActionDialogsState } from '../model/use-member-actions'
import { ChangeRoleDialog } from './ChangeRoleDialog'
import { InviteLinkDialog } from './InviteLinkDialog'
import { PasswordResetDialog } from './PasswordResetDialog'
import { SetPasswordDialog } from './SetPasswordDialog'
import { SuspendUserDialog } from './SuspendUserDialog'

/**
 * The six dialogs behind the member action menu (suspend reason, change role,
 * password-reset link, set password, invite link, remove confirmation), driven purely by a
 * `MemberActionDialogsState`. Shared by the users list page and the member detail
 * page so both surfaces get identical dialog behavior from one place.
 */
export function MemberActionDialogs({
  dialogs,
}: {
  dialogs: MemberActionDialogsState
}) {
  const { t } = useTranslation()

  return (
    <>
      <SuspendUserDialog
        member={dialogs.suspendTarget}
        open={!!dialogs.suspendTarget}
        onOpenChange={(o) => !o && dialogs.setSuspendTarget(null)}
        isPending={dialogs.suspendPending}
        onConfirm={dialogs.confirmSuspend}
      />
      <ChangeRoleDialog
        member={dialogs.roleTarget}
        open={!!dialogs.roleTarget}
        onOpenChange={(o) => !o && dialogs.setRoleTarget(null)}
        isPending={dialogs.rolePending}
        onConfirm={dialogs.confirmChangeRole}
      />
      <PasswordResetDialog
        member={dialogs.passwordReset?.member ?? null}
        result={dialogs.passwordReset?.result ?? null}
        open={!!dialogs.passwordReset}
        onOpenChange={(o) => !o && dialogs.setPasswordReset(null)}
      />
      <SetPasswordDialog
        member={dialogs.setPasswordTarget}
        open={!!dialogs.setPasswordTarget}
        onOpenChange={(o) => !o && dialogs.setSetPasswordTarget(null)}
        isPending={dialogs.setPasswordPending}
        onConfirm={dialogs.confirmSetPassword}
      />
      <InviteLinkDialog
        member={dialogs.inviteLink?.member ?? null}
        result={dialogs.inviteLink?.result ?? null}
        emailRequested={dialogs.inviteLink?.emailRequested ?? false}
        open={!!dialogs.inviteLink}
        onOpenChange={(o) => !o && dialogs.setInviteLink(null)}
      />
      <ConfirmDialog
        open={!!dialogs.removeTarget}
        onOpenChange={(o) => !o && dialogs.setRemoveTarget(null)}
        title={t('users.removeDialog.title')}
        description={
          dialogs.removeTarget
            ? t('users.removeDialog.description', {
                name: userLabel(dialogs.removeTarget),
              })
            : ''
        }
        confirmLabel={t('users.removeDialog.confirm')}
        isLoading={dialogs.removePending}
        onConfirm={dialogs.confirmRemove}
      />
    </>
  )
}
