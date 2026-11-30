import { useNavigate, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { authStore } from '@/core/auth/auth-store'
import { useCan } from '@/core/permissions/permission-hooks'
import { DetailLayout } from '@/shared/components/layout/detail-layout'
import { userLabel } from '@/shared/lib/user-label'

import { usePlatformUserQuery } from '../api/queries'
import { BadgeCard } from '../badge/components/BadgeCard'
import {
  MemberAccessCard,
  MemberContactCard,
  MemberDetailNotFound,
  MemberDetailSkeleton,
  MemberProfileHero,
  MemberTimelineCard,
} from '../components/detail'
import { MemberActionDialogs } from '../components/MemberActionDialogs'
import { useMemberActions } from '../model/use-member-actions'

export function UserDetailPage() {
  const { t } = useTranslation()
  const { userId } = useParams({ from: '/_app/platform/users/$userId/' })
  const navigate = useNavigate()
  const org = authStore((s) => s.organization)
  const currentUser = authStore((s) => s.user)
  const orgId = org?.id

  const { data: member, isLoading } = usePlatformUserQuery(orgId, userId)
  const canManage = useCan('platform.users.manage')
  const canBarcode = useCan('platform.users.barcode')

  const { isSelf, statusPendingId, rowHandlers, dialogs } = useMemberActions(
    orgId,
    currentUser?.id,
    {
      onRemoved: () => void navigate({ to: '/platform/users' }),
    }
  )

  if (isLoading) return <MemberDetailSkeleton />
  if (!member) return <MemberDetailNotFound />

  const memberIsSelf = isSelf(member)
  const isPending = !member.accepted_at

  return (
    <>
      <DetailLayout
        crumbs={[
          { label: t('users.page.title'), to: '/platform/users' },
          { label: userLabel(member) },
        ]}
        title={userLabel(member)}
        titleSrOnly
        hero={
          <MemberProfileHero
            member={member}
            orgId={orgId}
            isSelf={memberIsSelf}
            canManage={canManage}
            statusPendingId={statusPendingId}
            handlers={rowHandlers}
          />
        }
      >
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,420px)]">
          <div className="space-y-6">
            <MemberAccessCard
              member={member}
              isSelf={memberIsSelf}
              orgId={orgId}
            />
            {canBarcode && !isPending && (
              <BadgeCard orgId={orgId} member={member} />
            )}
          </div>
          <div className="space-y-6 lg:sticky lg:top-4">
            <MemberContactCard member={member} />
            <MemberTimelineCard member={member} />
          </div>
        </div>
      </DetailLayout>
      <MemberActionDialogs dialogs={dialogs} />
    </>
  )
}
