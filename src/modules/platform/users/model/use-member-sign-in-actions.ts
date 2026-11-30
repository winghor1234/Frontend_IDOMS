import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { confirm } from '@/shared/components/ui/confirm'
import { userLabel } from '@/shared/lib/user-label'

import {
  useResetMfaMutation,
  useSendPasswordResetMutation,
  useSetPasswordMutation,
} from '../api/mutations'
import type {
  PasswordResetIssuedResponse,
  PlatformMember,
  SetPasswordInput,
} from '../api/types'
import { useCopy } from './use-copy'

export interface SignInDialogsState {
  passwordReset: {
    member: PlatformMember
    result: PasswordResetIssuedResponse
  } | null
  setPasswordReset: (
    v: { member: PlatformMember; result: PasswordResetIssuedResponse } | null
  ) => void
  setPasswordTarget: PlatformMember | null
  setSetPasswordTarget: (m: PlatformMember | null) => void
  /** Resolves when the password is set; rejects with the API error for the dialog to show. */
  confirmSetPassword: (
    member: PlatformMember,
    input: SetPasswordInput
  ) => Promise<void>
  setPasswordPending: boolean
}

/**
 * The sign-in half of a member's ⋮ menu — copy their username / email / id, reset or set their
 * password, reset their 2FA — composed by `useMemberActions`. Kept together because every one
 * of them answers to the same managed-account rule; `signInActions` decides which are offered.
 */
export function useMemberSignInActions(orgId: string | undefined) {
  const { t } = useTranslation()
  const copy = useCopy()
  const resetMfa = useResetMfaMutation(orgId)
  const sendPasswordReset = useSendPasswordResetMutation()
  const setPassword = useSetPasswordMutation(orgId)

  const [passwordReset, setPasswordReset] =
    React.useState<SignInDialogsState['passwordReset']>(null)
  const [setPasswordTarget, setSetPasswordTarget] =
    React.useState<PlatformMember | null>(null)

  const onCopyEmail = React.useCallback(
    (m: PlatformMember) => {
      if (m.email) void copy(m.email, t('users.toast.emailCopied'))
    },
    [copy, t]
  )
  const onCopyUsername = React.useCallback(
    (m: PlatformMember) => {
      if (m.username)
        void copy(m.username, t('users.signIn.toast.usernameCopied'))
    },
    [copy, t]
  )
  const onCopyId = React.useCallback(
    (m: PlatformMember) => void copy(m.id, t('users.toast.idCopied')),
    [copy, t]
  )

  const onResetMfa = React.useCallback(
    async (member: PlatformMember) => {
      const ok = await confirm({
        title: t('users.resetMfaDialog.title'),
        description: t('users.resetMfaDialog.description', {
          name: userLabel(member),
        }),
        confirmText: t('users.resetMfaDialog.confirm'),
        cancelText: t('users.cancel'),
        confirmVariant: 'destructive',
      })
      if (!ok) return
      resetMfa.mutate(member.id, {
        onSuccess: () => toast.success(t('users.toast.mfaReset')),
        onError: () => toast.error(t('users.toast.mfaResetFailed')),
      })
    },
    [resetMfa, t]
  )

  /**
   * "Send password reset" for someone with an email — mailed, and the link comes back to share
   * as well. "Copy reset link" for someone without one: the link is the only way to reach them,
   * so it goes straight to the clipboard, and the dialog shows it too in case that was denied.
   */
  const onSendPasswordReset = React.useCallback(
    async (member: PlatformMember) => {
      let result: PasswordResetIssuedResponse
      try {
        result = await sendPasswordReset.mutateAsync(member.id)
      } catch {
        toast.error(t('users.toast.passwordResetFailed'))
        return
      }
      setPasswordReset({ member, result })
      if (!result.reset_url) {
        toast.success(t('users.signIn.toast.resetEmailed'))
      } else if (result.emailed) {
        toast.success(t('users.toast.passwordResetSent'))
      } else {
        try {
          await navigator.clipboard.writeText(result.reset_url)
          toast.success(t('users.signIn.toast.resetLinkCopied'))
        } catch {
          /* the dialog is already showing the link */
        }
      }
    },
    [sendPasswordReset, t]
  )

  const onSetPassword = React.useCallback(
    (member: PlatformMember) => setSetPasswordTarget(member),
    []
  )
  const confirmSetPassword = React.useCallback(
    async (member: PlatformMember, input: SetPasswordInput) => {
      await setPassword.mutateAsync({ id: member.id, ...input })
    },
    [setPassword]
  )

  const dialogs: SignInDialogsState = {
    passwordReset,
    setPasswordReset,
    setPasswordTarget,
    setSetPasswordTarget,
    confirmSetPassword,
    setPasswordPending: setPassword.isPending,
  }

  return {
    handlers: {
      onCopyEmail,
      onCopyUsername,
      onCopyId,
      onResetMfa,
      onSendPasswordReset,
      onSetPassword,
    },
    dialogs,
  }
}
