import { Lock } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { FormSectionCard } from '@/shared/components/form'
import { Badge } from '@/shared/components/ui/badge'

import type { PlatformOrganization } from '../../api/queries'

const STATUS_TONE: Record<string, 'success' | 'warning' | 'destructive'> = {
  ACTIVE: 'success',
  SUSPENDED: 'warning',
  ARCHIVED: 'destructive',
}

function LockedRow({
  label,
  value,
  note,
}: {
  label: string
  value: ReactNode
  note?: string
}) {
  return (
    <div className="flex flex-col gap-1 border-border/50 border-b py-3 last:border-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="min-w-0 space-y-1 font-medium text-sm sm:max-w-md sm:text-right">
        <div>{value}</div>
        {note && (
          <p className="font-normal text-muted-foreground text-xs">{note}</p>
        )}
      </dd>
    </div>
  )
}

/**
 * The facts an owner cannot change, as a definition list rather than disabled inputs.
 *
 * A greyed-out `<input>` invites clicking and then has to explain itself; a `<dl>` reads
 * as "this is a fact about your account" and takes no tab stops. It carries no form
 * state at all — these fields are absent from the schema, not merely disabled.
 */
export function OrganizationLockedCard({ org }: { org: PlatformOrganization }) {
  const { t, i18n } = useTranslation()
  const none = t('organization.form.none')

  return (
    <FormSectionCard
      icon={<Lock aria-hidden />}
      accent="violet"
      title={t('organization.form.sectionLocked')}
      description={t('organization.form.sectionLockedDesc')}
    >
      <dl>
        <LockedRow
          label={t('organization.form.slug')}
          value={<span className="font-mono">{org.slug ?? none}</span>}
        />
        <LockedRow
          label={t('organization.form.currency')}
          value={org.currency_code}
          note={t('organization.form.currencyLockedNote')}
        />
        <LockedRow
          label={t('organization.form.supportTier')}
          value={
            org.support_tier ? (
              <Badge variant="outline" className="capitalize">
                {org.support_tier}
              </Badge>
            ) : (
              none
            )
          }
        />
        <LockedRow
          label={t('organization.form.status')}
          value={
            org.status ? (
              <Badge variant={STATUS_TONE[org.status] ?? 'secondary'}>
                {org.status.toLowerCase()}
              </Badge>
            ) : (
              none
            )
          }
        />
        <LockedRow
          label={t('organization.form.createdAt')}
          value={new Date(org.created_at).toLocaleDateString(i18n.language)}
        />
      </dl>
    </FormSectionCard>
  )
}
