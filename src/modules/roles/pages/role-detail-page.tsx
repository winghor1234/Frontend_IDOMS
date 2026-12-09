import { Link, useNavigate, useParams, useSearch } from '@tanstack/react-router'
import { CheckCircle2, Copy, Lock, Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Banner } from '@/modules/common/components/banner'
import { DetailTitle } from '@/modules/common/components/detail-title'
import { SummaryStrip } from '@/modules/common/components/summary-strip'
import { dmy } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { useRole } from '../api/queries'
import { MembersCard } from '../components/members-card'
import { PermissionView } from '../components/permission-view'
import { RoleStatusChip, RoleTypeChip } from '../components/role-chips'
import { useMatrix } from '../hooks/use-matrix'
import { useRoleActions } from '../hooks/use-role-actions'
import { allCodes, areasReached, countIn } from '../model/roles.rules'

/** One role (design `Rol` detail): what it may do per area, and who holds it. */
export function RoleDetailPage() {
  const { roleId } = useParams({ from: '/_app/platform/roles/$roleId/' })
  const { saved } = useSearch({ from: '/_app/platform/roles/$roleId/' })
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.roles' })
  const navigate = useNavigate()
  const actions = useRoleActions(() => navigate({ to: '/platform/roles' }))
  const { matrix, total, ready } = useMatrix()
  const { data: r, isLoading } = useRole(roleId)

  if (!r)
    return isLoading ? null : (
      <p className="text-muted-foreground">{t('modules.common.loadError')}</p>
    )

  const granted = new Set(r.permission_codes)
  return (
    <div className="space-y-5">
      <DetailTitle
        listTo="/platform/roles"
        listLabel={k('title')}
        current={r.name}
        backLabel={k('back')}
        title={
          <>
            {r.name}
            <RoleTypeChip role={r} />
            <RoleStatusChip role={r} />
          </>
        }
        sub={r.description}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/platform/roles/create" search={{ from: r.id }}>
                <Copy className="mr-2 size-4" />
                {k('duplicate')}
              </Link>
            </Button>
            {!r.is_system && (
              <>
                <Button
                  variant="outline"
                  className="border-destructive text-destructive hover:text-destructive"
                  disabled={actions.busy}
                  onClick={() => actions.askToggle(r)}
                >
                  {k(r.is_active ? 'deactivate' : 'activate')}
                </Button>
                <Button
                  variant="outline"
                  disabled={r.member_count > 0 || actions.busy}
                  title={
                    r.member_count > 0
                      ? k('why.members', { n: r.member_count })
                      : undefined
                  }
                  onClick={() => actions.askDelete(r)}
                >
                  {k('delete')}
                </Button>
                <Button asChild>
                  <Link
                    to="/platform/roles/$roleId/edit"
                    params={{ roleId: r.id }}
                  >
                    <Pencil className="mr-2 size-4" />
                    {k('edit')}
                  </Link>
                </Button>
              </>
            )}
          </>
        }
      />

      {saved && (
        <Banner tone="ok" icon={CheckCircle2}>
          {k('savedNext')}{' '}
          <Link to="/platform/users" className="font-semibold underline">
            {k('members.assign')}
          </Link>
        </Banner>
      )}
      {r.is_system && (
        <Banner tone="info" icon={Lock}>
          {k('systemLocked')}
        </Banner>
      )}

      <SummaryStrip
        cells={[
          {
            label: k('hero.perms'),
            value: k('ofTotal', {
              n: countIn(allCodes(matrix), granted),
              total,
            }),
          },
          {
            label: k('hero.areas'),
            value: k('ofTotal', {
              n: areasReached(matrix, granted),
              total: matrix.length,
            }),
          },
          {
            label: k('hero.members'),
            value: k('people', { n: r.member_count }),
          },
          { label: k('hero.created'), value: dmy(r.created_at) },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        {ready ? <PermissionView matrix={matrix} granted={granted} /> : <div />}
        <aside>
          <MembersCard roleId={r.id} count={r.member_count} />
        </aside>
      </div>
      {actions.dialog}
    </div>
  )
}
