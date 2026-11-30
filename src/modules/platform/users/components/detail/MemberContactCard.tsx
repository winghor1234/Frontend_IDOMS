import { Phone } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import type { PlatformMember } from '@/modules/platform/users/api/types'
import { SectionCard } from '@/shared/components/layout/section-card'
import { CopyValue } from '@/shared/components/ui/copy-value'
import { usernameHandle } from '@/shared/lib/user-label'

function ContactRow({
  label,
  value,
  copyValue,
  hint,
}: {
  label: string
  value: ReactNode
  copyValue?: string
  /** A short note under the value — why an empty field matters. */
  hint?: string
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b py-2 last:border-0">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="min-w-0 text-right font-medium text-sm">
        {copyValue ? (
          <CopyValue value={copyValue} className="justify-end" />
        ) : (
          <span className="truncate">{value}</span>
        )}
        {hint ? (
          <span className="block font-normal text-muted-foreground text-xs">
            {hint}
          </span>
        ) : null}
      </dd>
    </div>
  )
}

export function MemberContactCard({ member }: { member: PlatformMember }) {
  const { t } = useTranslation()
  return (
    <SectionCard
      icon={<Phone className="size-4" />}
      title={t('users.detail.contact.title')}
    >
      <dl>
        <ContactRow
          label={t('users.signIn.username')}
          value={usernameHandle(member.username) ?? '—'}
          copyValue={member.username ?? undefined}
        />
        <ContactRow
          label={t('users.detail.contact.email')}
          value={member.email ?? '—'}
          copyValue={member.email ?? undefined}
          // Without an address "Forgot password" has nowhere to send the link.
          hint={
            member.email ? undefined : t('users.signIn.contact.noEmailHint')
          }
        />
        <ContactRow
          label={t('users.detail.contact.phone')}
          value={member.phone ?? '—'}
        />
        <ContactRow
          label={t('users.detail.contact.staffId')}
          value={member.staff_id ?? '—'}
        />
        <ContactRow
          label={t('users.detail.contact.position')}
          value={member.staff_title ?? '—'}
        />
        <ContactRow
          label={t('users.detail.contact.userId')}
          value={`${member.id.slice(0, 12)}…`}
          copyValue={member.id}
        />
      </dl>
    </SectionCard>
  )
}
