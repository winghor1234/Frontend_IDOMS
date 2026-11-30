import { Link } from '@tanstack/react-router'
import type { ColumnDef } from '@tanstack/react-table'
import type { TFunction } from 'i18next'
import { KeySquare, Lock, Shield, Users } from 'lucide-react'

import { cn } from '@/core/utils/cn'
import { Badge } from '@/shared/components/ui/badge'
import { Switch } from '@/shared/components/ui/switch'

import type { PlatformRole } from '../../api/types'
import {
  moduleIconFor,
  moduleOrder,
  parsePermission,
} from '../../lib/permission-catalog'
import { RoleRowActions } from './RoleRowActions'

/** Distinct modules a role's permission codes touch, in catalog display order. */
function distinctModules(codes: string[]): string[] {
  const set = new Set<string>()
  for (const code of codes) set.add(parsePermission(code).module)
  return [...set].sort((a, b) => moduleOrder(a) - moduleOrder(b))
}

function moduleLabel(t: TFunction, key: string): string {
  return t(`roles.permissions.modules.${key}`, {
    defaultValue: key.charAt(0).toUpperCase() + key.slice(1),
  })
}

/** Rounded icon tile — Shield (system) / KeySquare (custom), dimmed when inactive. */
function RoleAvatar({ role }: { role: PlatformRole }) {
  const Icon = role.is_system ? Shield : KeySquare
  return (
    <div
      className={cn(
        'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1',
        role.is_system
          ? 'bg-primary/10 text-primary ring-primary/20'
          : 'bg-violet-500/10 text-violet-600 ring-violet-500/20 dark:text-violet-400',
        !role.is_active && 'opacity-50 grayscale'
      )}
    >
      <Icon className="h-5 w-5" />
    </div>
  )
}

/** Permission count + a compact strip of the modules the role touches. */
function PermissionCoverage({ role, t }: { role: PlatformRole; t: TFunction }) {
  const count = role.permission_codes.length
  if (count === 0) {
    return (
      <span className="text-muted-foreground text-sm">
        {t('roles.list.table.noPermissions')}
      </span>
    )
  }
  const modules = distinctModules(role.permission_codes)
  const shown = modules.slice(0, 5)
  const overflow = modules.length - shown.length
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline gap-1.5">
        <span className="font-semibold text-sm tabular-nums">{count}</span>
        <span className="text-muted-foreground text-xs">
          {t('roles.list.table.modulesCount', { count: modules.length })}
        </span>
      </div>
      <div className="flex items-center gap-1">
        {shown.map((key) => {
          const Icon = moduleIconFor(key)
          return (
            <span
              key={key}
              title={moduleLabel(t, key)}
              className="flex h-5 w-5 items-center justify-center rounded bg-muted text-muted-foreground"
            >
              <Icon className="h-3 w-3" />
            </span>
          )
        })}
        {overflow > 0 && (
          <span className="text-muted-foreground text-xs tabular-nums">
            +{overflow}
          </span>
        )}
      </div>
    </div>
  )
}

export type RoleColumnsOptions = {
  t: TFunction
  canManage: boolean
  /** Role id whose status toggle is mid-flight (disables just that switch). */
  statusPendingId: string | null
  formatDate: (date: string | Date) => string
  onView: (role: PlatformRole) => void
  onEdit: (role: PlatformRole) => void
  onDuplicate: (role: PlatformRole) => void
  onToggleStatus: (role: PlatformRole) => void
  onCopyId: (role: PlatformRole) => void
  onDelete: (role: PlatformRole) => void
}

export function buildRoleColumns({
  t,
  canManage,
  statusPendingId,
  formatDate,
  onView,
  onEdit,
  onDuplicate,
  onToggleStatus,
  onCopyId,
  onDelete,
}: RoleColumnsOptions): ColumnDef<PlatformRole>[] {
  return [
    {
      id: 'name',
      accessorFn: (r) => r.name,
      header: t('roles.list.table.colRole'),
      enableSorting: true,
      cell: ({ row }) => {
        const role = row.original
        return (
          <div className="flex items-center gap-3">
            <RoleAvatar role={role} />
            <div className="min-w-0">
              <Link
                to="/platform/roles/$roleId"
                params={{ roleId: role.id }}
                className={cn(
                  'font-medium underline-offset-4 hover:underline',
                  role.is_active ? 'text-foreground' : 'text-muted-foreground'
                )}
              >
                {role.name}
              </Link>
              <p className="line-clamp-1 text-muted-foreground text-xs">
                {role.description || t('roles.list.table.noDescription')}
              </p>
            </div>
          </div>
        )
      },
    },
    {
      id: 'type',
      accessorFn: (r) => (r.is_system ? 1 : 0),
      header: t('roles.list.table.colType'),
      enableSorting: true,
      cell: ({ row }) => {
        const isSystem = row.original.is_system
        return (
          <Badge
            variant={isSystem ? 'secondary' : 'outline'}
            className="gap-1 font-normal"
          >
            {isSystem ? (
              <Lock className="h-3 w-3" />
            ) : (
              <KeySquare className="h-3 w-3" />
            )}
            {isSystem
              ? t('roles.list.table.system')
              : t('roles.list.table.custom')}
          </Badge>
        )
      },
    },
    {
      id: 'status',
      accessorFn: (r) => (r.is_active ? 1 : 0),
      header: t('roles.list.table.colStatus'),
      enableSorting: true,
      cell: ({ row }) => {
        const role = row.original
        // System roles are always active and locked.
        if (role.is_system) {
          return (
            <span
              className="inline-flex items-center gap-1.5"
              title={t('roles.list.table.locked')}
            >
              <Lock className="h-3 w-3 text-muted-foreground" />
              <Badge variant="success" className="font-normal">
                {t('roles.list.table.statusActive')}
              </Badge>
            </span>
          )
        }
        if (!canManage) {
          return (
            <Badge
              variant={role.is_active ? 'success' : 'secondary'}
              className="font-normal"
            >
              {role.is_active
                ? t('roles.list.table.statusActive')
                : t('roles.list.table.statusInactive')}
            </Badge>
          )
        }
        const pending = statusPendingId === role.id
        return (
          <div className="flex items-center gap-2">
            <Switch
              checked={role.is_active}
              disabled={pending}
              onCheckedChange={() => onToggleStatus(role)}
              aria-label={t('roles.list.table.toggleAria', { name: role.name })}
            />
            <span
              className={cn(
                'text-sm',
                role.is_active
                  ? 'font-medium text-emerald-600 dark:text-emerald-400'
                  : 'text-muted-foreground'
              )}
            >
              {role.is_active
                ? t('roles.list.table.statusActive')
                : t('roles.list.table.statusInactive')}
            </span>
          </div>
        )
      },
    },
    {
      id: 'permissions',
      accessorFn: (r) => r.permission_codes.length,
      header: t('roles.list.table.colPermissions'),
      enableSorting: true,
      cell: ({ row }) => <PermissionCoverage role={row.original} t={t} />,
    },
    {
      id: 'members',
      accessorFn: (r) => r.member_count ?? 0,
      header: t('roles.list.table.colMembers'),
      enableSorting: true,
      cell: ({ row }) => {
        const count = row.original.member_count ?? 0
        if (count === 0) {
          return (
            <span className="text-muted-foreground text-sm">
              {t('roles.list.table.noMembers')}
            </span>
          )
        }
        return (
          <span
            className="inline-flex items-center gap-1.5"
            title={t('roles.list.table.memberCount', { count })}
          >
            <Users className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="font-medium text-sm tabular-nums">{count}</span>
          </span>
        )
      },
    },
    {
      id: 'created',
      accessorFn: (r) => r.created_at,
      header: t('roles.list.table.colCreated'),
      enableSorting: true,
      cell: ({ row }) => (
        <span className="text-muted-foreground text-sm tabular-nums">
          {formatDate(row.original.created_at)}
        </span>
      ),
    },
    {
      id: 'actions',
      header: '',
      enableSorting: false,
      size: 56,
      cell: ({ row }) => (
        <RoleRowActions
          role={row.original}
          canManage={canManage}
          statusPending={statusPendingId === row.original.id}
          onView={onView}
          onEdit={onEdit}
          onDuplicate={onDuplicate}
          onToggleStatus={onToggleStatus}
          onCopyId={onCopyId}
          onDelete={onDelete}
        />
      ),
    },
  ]
}
