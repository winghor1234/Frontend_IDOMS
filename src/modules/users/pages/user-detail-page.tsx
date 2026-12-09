import { Link, useNavigate, useParams, useSearch } from '@tanstack/react-router'
import { ChevronRight, Lock, Pencil } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { authStore } from '@/core/auth/auth-store'
import { cn } from '@/core/utils/cn'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { useRoles } from '@/modules/roles/api/queries'
import { Button } from '@/shared/components/ui/button'
import { usersApi } from '../api/client'
import { useUser, useUserWrite } from '../api/queries'
import { AccessTab } from '../components/access-tab'
import { OverviewTab } from '../components/overview-tab'
import { RoleDialog } from '../components/role-dialog'
import { SecurityTab } from '../components/security-tab'
import { Avatar, MfaStatus, UserStatusChip } from '../components/user-chips'
import { useUserActions } from '../hooks/use-user-actions'
import { DETAIL_TABS, type DetailTab, type Member } from '../model/types'
import {
  detailAction,
  displayName,
  initialOf,
  statusLock,
} from '../model/users.rules'

/** One account (design `Usr` detail): header actions, then overview / access / security tabs. */
export function UserDetailPage() {
  const { userId } = useParams({ from: '/_app/platform/users/$userId/' })
  const search = useSearch({ from: '/_app/platform/users/$userId/' })
  const navigate = useNavigate({ from: '/platform/users/$userId/' })
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.users' })
  const selfId = authStore((s) => s.user?.id)
  const actions = useUserActions(selfId)
  const { data: m, isLoading } = useUser(userId)
  const [roleOpen, setRoleOpen] = useState(false)
  const roles = useRoles().data ?? []
  const assign = useUserWrite((roleId: string) =>
    usersApi.assignRole(userId, roleId)
  )
  const tab = search.tab ?? 'overview'

  if (!m)
    return isLoading ? null : (
      <p className="text-muted-foreground">{t('modules.common.loadError')}</p>
    )

  const lock = statusLock(m, selfId)
  const primary = detailAction(m, selfId)
  const canChangeRole = !lock

  return (
    <div className="space-y-5">
      <nav
        aria-label="breadcrumb"
        className="flex items-center gap-1 text-muted-foreground text-sm"
      >
        <Link to="/platform/users" className="hover:text-foreground">
          {k('title')}
        </Link>
        <ChevronRight aria-hidden className="size-3.5" />
        <b className="text-foreground">{displayName(m)}</b>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-card p-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <Avatar initial={initialOf(m)} large />
          <span className="min-w-0 space-y-1">
            <h1 className="m-0 font-bold text-xl">{displayName(m)}</h1>
            <span className="block text-muted-foreground text-sm">
              {[
                m.username && `@${m.username}`,
                m.role?.name ?? k('noRole'),
                m.unit && k(`unit.${m.unit}`),
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
            <span className="flex flex-wrap items-center gap-3">
              <UserStatusChip member={m} />
              <MfaStatus on={m.mfa_enabled} prefix="2FA " />
            </span>
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link to="/platform/users/$userId/edit" params={{ userId: m.id }}>
              <Pencil className="mr-2 size-4" />
              {k('edit')}
            </Link>
          </Button>
          <Button
            disabled={actions.busy}
            onClick={() =>
              actions[primary === 'reset' ? 'resetLink' : primary](m)
            }
          >
            {k(`detailAct.${primary}`)}
          </Button>
          {!lock && (
            <Button
              variant="outline"
              className="border-destructive text-destructive hover:text-destructive"
              disabled={actions.busy}
              onClick={() =>
                m.status === 'SUSPENDED'
                  ? actions.lift(m)
                  : actions.askSuspend(m)
              }
            >
              {k(m.status === 'SUSPENDED' ? 'act.lift' : 'suspend')}
            </Button>
          )}
        </div>
      </div>

      {m.status === 'SUSPENDED' && (
        <Banner tone="bad" icon={Lock}>
          {k('suspendedBanner', { reason: m.status_reason ?? '—' })}
        </Banner>
      )}

      <section className="overflow-hidden rounded-lg border bg-card">
        <fieldset
          aria-label={k('detailTabs')}
          className="m-0 flex flex-wrap gap-1 border-b px-3"
        >
          {DETAIL_TABS.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={tab === d}
              onClick={() =>
                navigate({
                  search: {
                    tab: d === 'overview' ? undefined : (d as DetailTab),
                  },
                  replace: true,
                })
              }
              className={cn(
                '-mb-px border-transparent border-b-2 px-3 py-2.5 font-medium text-muted-foreground text-sm',
                'aria-pressed:border-primary aria-pressed:text-foreground'
              )}
            >
              {k(`dtab.${d}`)}
            </button>
          ))}
        </fieldset>
        {tab === 'overview' && <OverviewTab member={m} />}
        {tab === 'access' && (
          <AccessTab
            member={m}
            onEditRole={canChangeRole ? () => setRoleOpen(true) : undefined}
          />
        )}
        {tab === 'security' && (
          <SecurityTab member={m} self={m.id === selfId} actions={actions} />
        )}
      </section>

      <RoleDialog
        key={`${m.id}-${roleOpen}`}
        open={roleOpen}
        name={displayName(m)}
        roles={roles}
        current={m.role_id ?? ''}
        busy={assign.isPending}
        onCancel={() => setRoleOpen(false)}
        onSave={(roleId) => saveRole(m, roleId)}
      />
      {actions.dialogs}
    </div>
  )

  async function saveRole(member: Member, roleId: string) {
    try {
      await assign.mutateAsync(roleId)
      toast.success(k('toast.roleSaved', { name: displayName(member) }))
      setRoleOpen(false)
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }
}
