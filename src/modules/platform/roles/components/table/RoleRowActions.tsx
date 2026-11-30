import {
  Clipboard,
  CopyPlus,
  Eye,
  MoreHorizontal,
  PencilLine,
  Power,
  PowerOff,
  Trash2,
} from 'lucide-react'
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

import type { PlatformRole } from '../../api/types'

export type RoleRowActionsProps = {
  role: PlatformRole
  canManage: boolean
  /** Disables the activate/deactivate item while a status request is in flight. */
  statusPending?: boolean
  onView: (role: PlatformRole) => void
  onEdit: (role: PlatformRole) => void
  onDuplicate: (role: PlatformRole) => void
  onToggleStatus: (role: PlatformRole) => void
  onCopyId: (role: PlatformRole) => void
  onDelete: (role: PlatformRole) => void
}

export function RoleRowActions({
  role,
  canManage,
  statusPending,
  onView,
  onEdit,
  onDuplicate,
  onToggleStatus,
  onCopyId,
  onDelete,
}: RoleRowActionsProps) {
  const { t } = useTranslation()
  const isSystem = role.is_system
  const isActive = role.is_active
  const hasMembers = (role.member_count ?? 0) > 0

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
          <MoreHorizontal className="h-4 w-4" />
          <span className="sr-only">{t('roles.list.rowActions.menu')}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onClick={() => onView(role)}>
          <Eye className="mr-2 h-3.5 w-3.5" />
          {t('roles.list.rowActions.view')}
        </DropdownMenuItem>

        {canManage && !isSystem && (
          <DropdownMenuItem onClick={() => onEdit(role)}>
            <PencilLine className="mr-2 h-3.5 w-3.5" />
            {t('roles.list.rowActions.edit')}
          </DropdownMenuItem>
        )}

        {canManage && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs">
              {t('roles.list.rowActions.quickActions')}
            </DropdownMenuLabel>

            {!isSystem && (
              <DropdownMenuItem
                disabled={statusPending}
                onClick={() => onToggleStatus(role)}
              >
                {isActive ? (
                  <PowerOff className="mr-2 h-3.5 w-3.5" />
                ) : (
                  <Power className="mr-2 h-3.5 w-3.5" />
                )}
                {isActive
                  ? t('roles.list.rowActions.deactivate')
                  : t('roles.list.rowActions.activate')}
              </DropdownMenuItem>
            )}

            <DropdownMenuItem onClick={() => onDuplicate(role)}>
              <CopyPlus className="mr-2 h-3.5 w-3.5" />
              {t('roles.list.rowActions.duplicate')}
            </DropdownMenuItem>
          </>
        )}

        <DropdownMenuItem onClick={() => onCopyId(role)}>
          <Clipboard className="mr-2 h-3.5 w-3.5" />
          {t('roles.list.rowActions.copyId')}
        </DropdownMenuItem>

        {canManage && !isSystem && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={hasMembers}
              onClick={() => onDelete(role)}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="mr-2 h-3.5 w-3.5" />
              {hasMembers
                ? t('roles.list.rowActions.deleteMembersHint')
                : t('roles.list.rowActions.delete')}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
