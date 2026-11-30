import { Link } from '@tanstack/react-router'
import { ArrowLeft, History, PencilLine } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { authStore } from '@/core/auth/auth-store'
import { useCan } from '@/core/permissions/permission-hooks'
import { RecordHistoryDrawer } from '@/modules/activity/components/RecordHistoryDrawer'
import { usePlatformRoleQuery } from '@/modules/platform/roles/api/queries'
import { PermissionSummaryList } from '@/modules/platform/roles/components/permission-summary-list'
import { usePlatformUsersQuery } from '@/modules/platform/users/api/queries'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { signInIdsLine, userLabel } from '@/shared/lib/user-label'

export function RoleDetailPage({ roleId }: { roleId: string }) {
  const { t } = useTranslation()
  const org = authStore((s) => s.organization)
  const { data: role, isLoading } = usePlatformRoleQuery(roleId)
  const { data: members = [] } = usePlatformUsersQuery(org?.id, {
    role_id: roleId,
  })
  // The drawer reads /system/history, which is guarded by `system.activity.read` —
  // without the code the request 403s, so don't offer the button at all.
  const canReadActivity = useCan('system.activity.read')
  const [historyOpen, setHistoryOpen] = useState(false)

  if (isLoading) return <LoadingState />
  if (!role)
    return (
      <EmptyState
        title={t('roles.form.notFoundTitle')}
        description={t('roles.form.notFoundDescription')}
      />
    )

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/platform/roles">
          <ArrowLeft className="mr-2 h-4 w-4" /> {t('roles.form.backToRoles')}
        </Link>
      </Button>

      <PageHeader
        title={role.name}
        description={role.description ?? undefined}
        actions={
          <>
            {canReadActivity && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setHistoryOpen(true)}
              >
                <History className="mr-2 h-4 w-4" />
                {t('roles.detail.viewHistory')}
              </Button>
            )}
            {role.is_system ? (
              <Button size="sm" disabled>
                <PencilLine className="mr-2 h-4 w-4" />
                {t('roles.detail.editRole')}
              </Button>
            ) : (
              <Button size="sm" asChild>
                <Link to="/platform/roles/$roleId/edit" params={{ roleId }}>
                  <PencilLine className="mr-2 h-4 w-4" />
                  {t('roles.detail.editRole')}
                </Link>
              </Button>
            )}
          </>
        }
      />

      {canReadActivity && (
        <RecordHistoryDrawer
          open={historyOpen}
          onOpenChange={setHistoryOpen}
          entityType="role"
          entityId={roleId}
          title={role.name}
        />
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>
              {t('roles.detail.permissionsTitle')} (
              {role.permission_codes.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <PermissionSummaryList codes={role.permission_codes} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              {t('roles.detail.membersTitle')} ({members.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {members.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                {t('roles.detail.noMembers')}
              </p>
            ) : (
              <ul className="space-y-2">
                {members.map((m) => (
                  <li key={m.id}>
                    <Link
                      to="/platform/users/$userId"
                      params={{ userId: m.id }}
                      className="text-sm hover:underline"
                    >
                      {userLabel(m)}
                    </Link>
                    <div className="text-muted-foreground text-xs">
                      {signInIdsLine(m)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
