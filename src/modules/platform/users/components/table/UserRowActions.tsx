import { Eye, MoreHorizontal, PencilLine, Trash2, UserCog } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'

import type { PlatformMember } from '../../api/types'
import { signInActions } from '../../model/sign-in-actions'
import {
  CopyIdentityItems,
  CredentialItems,
  InviteItems,
  StatusItems,
  type UserRowActionsHandlers,
} from './UserRowMenuItems'

export type { UserRowActionsHandlers } from './UserRowMenuItems'

export type UserRowActionsProps = UserRowActionsHandlers & {
  member: PlatformMember
  canManage: boolean
  isSelf: boolean
  statusPending: boolean
  /** Hides "Open profile" — for the menu rendered ON the profile page itself. */
  hideOpenProfile?: boolean
}

export function UserRowActions({
  member,
  canManage,
  isSelf,
  statusPending,
  hideOpenProfile,
  ...handlers
}: UserRowActionsProps) {
  const { t } = useTranslation()
  // Read-only viewers reach the profile via the row-name link; no menu for them.
  if (!canManage) return null

  const actions = signInActions(member, isSelf)
  const canRole = !member.is_owner && !isSelf
  const canRemove = !member.is_owner && !isSelf

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
          <MoreHorizontal className="h-4 w-4" />
          <span className="sr-only">{t('users.rowActions.menu')}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {!hideOpenProfile && (
          <DropdownMenuItem onClick={() => handlers.onOpenProfile(member.id)}>
            <Eye className="mr-2 h-3.5 w-3.5" />
            {t('users.rowActions.openProfile')}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => handlers.onEdit(member.id)}>
          <PencilLine className="mr-2 h-3.5 w-3.5" />
          {t('users.rowActions.edit')}
        </DropdownMenuItem>
        <CopyIdentityItems
          member={member}
          actions={actions}
          handlers={handlers}
        />

        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs">
          {t('users.rowActions.quickActions')}
        </DropdownMenuLabel>

        <InviteItems member={member} actions={actions} handlers={handlers} />

        {canRole && (
          <DropdownMenuItem onClick={() => handlers.onChangeRole(member)}>
            <UserCog className="mr-2 h-3.5 w-3.5" />
            {t('users.rowActions.changeRole')}
          </DropdownMenuItem>
        )}

        <StatusItems
          member={member}
          isSelf={isSelf}
          statusPending={statusPending}
          handlers={handlers}
        />
        <CredentialItems
          member={member}
          actions={actions}
          handlers={handlers}
        />

        {canRemove && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => handlers.onRemove(member)}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="mr-2 h-3.5 w-3.5" />
              {t('users.rowActions.remove')}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
