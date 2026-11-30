import { Link } from '@tanstack/react-router'
import { ChevronRight, Shield } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { cn } from '@/core/utils/cn'
import { formatDate } from '@/core/utils/date'
import {
  usePermissionsQuery,
  usePlatformRoleQuery,
  usePlatformRolesQuery,
} from '@/modules/platform/roles/api/queries'
import { PermissionChip } from '@/modules/platform/roles/components/permission-chip'
import { coverageByModule } from '@/modules/platform/roles/lib/permission-coverage'
import { usePermissionLabels } from '@/modules/platform/roles/lib/permission-labels'
import { useAssignRoleMutation } from '@/modules/platform/users/api/mutations'
import type { PlatformMember } from '@/modules/platform/users/api/types'
import { SectionCard } from '@/shared/components/layout/section-card'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/shared/components/ui/collapsible'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { Skeleton } from '@/shared/components/ui/skeleton'

const LEVEL_BADGE = {
  full: 'success',
  partial: 'info',
  none: 'muted',
} as const

/**
 * Role & Access Control — one row per module the member's role has ANY permission in,
 * badged Full/Partial access, expandable to the granted permission chips. Reuses the
 * humanization layer built for the roles module (`permission-catalog`/`permission-labels`)
 * rather than inventing a second taxonomy of "capabilities".
 */
export function MemberAccessCard({
  member,
  isSelf,
  orgId,
}: {
  member: PlatformMember
  isSelf: boolean
  orgId: string | undefined
}) {
  const { t } = useTranslation()
  const { data: roles = [] } = usePlatformRolesQuery()
  const { data: role, isLoading: isRoleLoading } = usePlatformRoleQuery(
    member.role.id
  )
  const { data: permissions = [], isLoading: isPermissionsLoading } =
    usePermissionsQuery()
  const isCoverageLoading = isRoleLoading || isPermissionsLoading
  const { moduleLabel, moduleIcon } = usePermissionLabels()
  const assignRole = useAssignRoleMutation(orgId)
  const [expanded, setExpanded] = useState<string | null>(null)

  const grantedCodes = role?.permission_codes ?? []
  const coverage = coverageByModule(grantedCodes, permissions)
  const grantedRows = coverage.filter((c) => c.level !== 'none')
  const restrictedCount = coverage.length - grantedRows.length
  const descByCode = new Map(permissions.map((p) => [p.code, p.description]))

  return (
    <SectionCard
      icon={<Shield className="size-4" />}
      title={t('users.detail.access.title')}
      description={t('users.detail.access.description')}
    >
      <div className="space-y-1">
        {isCoverageLoading ? (
          <div className="space-y-2 py-1">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : (
          grantedRows.length === 0 && (
            <p className="py-2 text-muted-foreground text-sm">
              {t('users.detail.access.noAccess')}
            </p>
          )
        )}
        {!isCoverageLoading &&
          grantedRows.map((row) => {
            const Icon = moduleIcon(row.module)
            const isOpen = expanded === row.module
            return (
              <Collapsible
                key={row.module}
                open={isOpen}
                onOpenChange={(o) => setExpanded(o ? row.module : null)}
              >
                <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-muted/50">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="icon-tile size-9 shrink-0">
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-sm">
                        {moduleLabel(row.module)}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {t('users.detail.access.grantedOf', {
                          granted: row.granted.length,
                          total: row.total,
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Badge variant={LEVEL_BADGE[row.level]}>
                      {row.level === 'full'
                        ? t('users.detail.access.fullAccess')
                        : t('users.detail.access.partialAccess')}
                    </Badge>
                    <ChevronRight
                      className={cn(
                        'size-4 text-muted-foreground transition-transform',
                        isOpen && 'rotate-90'
                      )}
                    />
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent className="flex flex-wrap gap-1.5 py-1 pr-2 pb-3 pl-14">
                  {row.granted.map((code) => (
                    <PermissionChip
                      key={code}
                      code={code}
                      description={descByCode.get(code)}
                    />
                  ))}
                </CollapsibleContent>
              </Collapsible>
            )
          })}
        {restrictedCount > 0 && (
          <p className="px-2 py-1.5 text-muted-foreground text-xs">
            {t('users.detail.access.restrictedCount', {
              count: restrictedCount,
            })}
          </p>
        )}
      </div>

      <div className="mt-4 space-y-2 border-t pt-4">
        <label
          className="font-medium text-foreground text-sm"
          htmlFor="member-role-select"
        >
          {t('users.detail.access.roleLabel')}
        </label>
        <Select
          value={member.role.id}
          onValueChange={async (role_id) => {
            if (role_id === member.role.id) return
            try {
              await assignRole.mutateAsync({ id: member.id, role_id })
              toast.success(t('users.detail.roleUpdated'))
            } catch (e) {
              toast.error(
                e instanceof Error ? e.message : t('users.detail.roleFailed')
              )
            }
          }}
          disabled={isSelf || member.is_owner}
        >
          <SelectTrigger id="member-role-select">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {roles.map((r) => (
              <SelectItem key={r.id} value={r.id}>
                {r.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {member.is_owner && (
          <p className="text-muted-foreground text-xs">
            {t('users.detail.access.ownerLocked')}
          </p>
        )}
        {member.role_expires_at && (
          <p className="text-muted-foreground text-xs">
            {t('users.detail.access.roleExpires', {
              date: formatDate(member.role_expires_at),
            })}
          </p>
        )}
        <Button variant="link" size="sm" className="h-auto p-0" asChild>
          <Link
            to="/platform/roles/$roleId"
            params={{ roleId: member.role.id }}
          >
            {t('users.detail.access.manageRole')}
          </Link>
        </Button>
      </div>
    </SectionCard>
  )
}
