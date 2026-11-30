import { useNavigate } from '@tanstack/react-router'
import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import {
  useAssignRoleMutation,
  useRemoveUserMutation,
  useResendInviteMutation,
  useSetUserStatusMutation,
} from '../api/mutations'
import type { InviteIssuedResponse, PlatformMember } from '../api/types'
import type { UserRowActionsHandlers } from '../components/table/UserRowActions'
import {
  type SignInDialogsState,
  useMemberSignInActions,
} from './use-member-sign-in-actions'

export interface MemberActionDialogsState extends SignInDialogsState {
  removeTarget: PlatformMember | null
  setRemoveTarget: (m: PlatformMember | null) => void
  confirmRemove: () => void
  removePending: boolean
  suspendTarget: PlatformMember | null
  setSuspendTarget: (m: PlatformMember | null) => void
  confirmSuspend: (member: PlatformMember, reason: string) => void
  suspendPending: boolean
  roleTarget: PlatformMember | null
  setRoleTarget: (m: PlatformMember | null) => void
  confirmChangeRole: (member: PlatformMember, roleId: string) => void
  rolePending: boolean
  inviteLink: {
    member: PlatformMember
    result: InviteIssuedResponse
    emailRequested: boolean
  } | null
  setInviteLink: (
    v: {
      member: PlatformMember
      result: InviteIssuedResponse
      emailRequested: boolean
    } | null
  ) => void
}

/**
 * The member-scoped half of what used to live entirely in `useUserListController`: every
 * mutation and dialog that acts on ONE member. Extracted so the detail page's ⋮ menu can
 * reach the same actions as the list row without a list (table state, filters, selection,
 * bulk fan-out) in tow. The list controller composes this hook rather than duplicating its
 * handlers; this one in turn composes `useMemberSignInActions` for the credential actions.
 */
export function useMemberActions(
  orgId: string | undefined,
  currentUserId: string | undefined,
  options: { onRemoved?: (member: PlatformMember) => void } = {}
) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { onRemoved } = options

  const signIn = useMemberSignInActions(orgId)
  const resend = useResendInviteMutation(orgId)
  const assignRole = useAssignRoleMutation(orgId)
  const setStatus = useSetUserStatusMutation(orgId)
  const remove = useRemoveUserMutation(orgId)

  const [statusPendingId, setStatusPendingId] = React.useState<string | null>(
    null
  )
  const [removeTarget, setRemoveTarget] = React.useState<PlatformMember | null>(
    null
  )
  const [suspendTarget, setSuspendTarget] =
    React.useState<PlatformMember | null>(null)
  const [roleTarget, setRoleTarget] = React.useState<PlatformMember | null>(
    null
  )
  const [inviteLink, setInviteLink] = React.useState<{
    member: PlatformMember
    result: InviteIssuedResponse
    emailRequested: boolean
  } | null>(null)

  const isSelf = React.useCallback(
    (m: PlatformMember) => currentUserId === m.id,
    [currentUserId]
  )

  const handleOpenProfile = React.useCallback(
    (userId: string) =>
      void navigate({ to: '/platform/users/$userId', params: { userId } }),
    [navigate]
  )
  const handleEdit = React.useCallback(
    (userId: string) =>
      void navigate({ to: '/platform/users/$userId/edit', params: { userId } }),
    [navigate]
  )

  // Direct Active↔Inactive change (Suspend has its own reason dialog).
  const handleSetStatus = React.useCallback(
    (member: PlatformMember, status: 'ACTIVE' | 'INACTIVE') => {
      setStatusPendingId(member.id)
      setStatus.mutate(
        { id: member.id, status },
        {
          onSuccess: () =>
            toast.success(
              status === 'ACTIVE'
                ? t('users.toast.activated')
                : t('users.toast.deactivated')
            ),
          onError: () => toast.error(t('users.toast.statusFailed')),
          onSettled: () => setStatusPendingId(null),
        }
      )
    },
    [setStatus, t]
  )

  const handleSuspend = React.useCallback(
    (member: PlatformMember) => setSuspendTarget(member),
    []
  )

  const confirmSuspend = React.useCallback(
    (member: PlatformMember, reason: string) => {
      setStatusPendingId(member.id)
      setStatus.mutate(
        { id: member.id, status: 'SUSPENDED', reason },
        {
          onSuccess: () => {
            toast.success(t('users.toast.suspended'))
            setSuspendTarget(null)
          },
          onError: () => toast.error(t('users.toast.statusFailed')),
          onSettled: () => setStatusPendingId(null),
        }
      )
    },
    [setStatus, t]
  )

  const handleChangeRole = React.useCallback(
    (member: PlatformMember) => setRoleTarget(member),
    []
  )

  const confirmChangeRole = React.useCallback(
    (member: PlatformMember, roleId: string) => {
      assignRole.mutate(
        { id: member.id, role_id: roleId },
        {
          onSuccess: () => {
            toast.success(t('users.toast.roleChanged'))
            setRoleTarget(null)
          },
          onError: () => toast.error(t('users.toast.roleChangeFailed')),
        }
      )
    },
    [assignRole, t]
  )

  const handleResendInvite = React.useCallback(
    async (member: PlatformMember) => {
      try {
        const result = await resend.mutateAsync({
          member_id: member.member_id,
          send_email: true,
        })
        setInviteLink({ member, result, emailRequested: true })
        toast.success(t('users.toast.inviteResent'))
      } catch {
        toast.error(t('users.toast.inviteResendFailed'))
      }
    },
    [resend, t]
  )

  const handleCopyInviteLink = React.useCallback(
    async (member: PlatformMember) => {
      let result: InviteIssuedResponse
      try {
        result = await resend.mutateAsync({
          member_id: member.member_id,
          send_email: false,
        })
      } catch {
        toast.error(t('users.toast.inviteLinkFailed'))
        return
      }
      setInviteLink({ member, result, emailRequested: false })
      if (!result.invite_url) return
      try {
        await navigator.clipboard.writeText(result.invite_url)
        toast.success(t('users.toast.inviteLinkCopied'))
      } catch {
        /* dialog is already showing the link */
      }
    },
    [resend, t]
  )

  const handleRemove = React.useCallback(
    (member: PlatformMember) => setRemoveTarget(member),
    []
  )
  const confirmRemove = React.useCallback(() => {
    if (!removeTarget) return
    const target = removeTarget
    remove.mutate(target.id, {
      onSuccess: () => {
        toast.success(t('users.toast.removed'))
        setRemoveTarget(null)
        onRemoved?.(target)
      },
      onError: () => toast.error(t('users.toast.removeFailed')),
    })
  }, [remove, removeTarget, t, onRemoved])

  const rowHandlers: UserRowActionsHandlers = {
    ...signIn.handlers,
    onOpenProfile: handleOpenProfile,
    onEdit: handleEdit,
    onCopyInviteLink: handleCopyInviteLink,
    onResendInvite: handleResendInvite,
    onChangeRole: handleChangeRole,
    onSetStatus: handleSetStatus,
    onSuspend: handleSuspend,
    onRemove: handleRemove,
  }

  const dialogs: MemberActionDialogsState = {
    ...signIn.dialogs,
    removeTarget,
    setRemoveTarget,
    confirmRemove,
    removePending: remove.isPending,
    suspendTarget,
    setSuspendTarget,
    confirmSuspend,
    suspendPending: setStatus.isPending,
    roleTarget,
    setRoleTarget,
    confirmChangeRole,
    rolePending: assignRole.isPending,
    inviteLink,
    setInviteLink,
  }

  return { isSelf, statusPendingId, rowHandlers, dialogs }
}

export type MemberActions = ReturnType<typeof useMemberActions>
