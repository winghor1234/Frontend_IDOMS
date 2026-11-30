import { startOfToday } from 'date-fns'
import { CalendarClock, ShieldCheck } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { FormDatePicker, FormSelect } from '@/shared/components/form'
import { Badge } from '@/shared/components/ui/badge'

import { Optional } from './Optional'
import type { RoleOption } from './options'
import { RolePreview } from './RolePreview'

/** "Role & access": the role (with a live preview of what it grants) and its optional expiry. */
export function RoleAccessSection({ roles }: { roles: RoleOption[] }) {
  const { t } = useTranslation()

  // Single-line labels keep the trigger readable (Radix mirrors the selected
  // item into the trigger, clamped to one line). Richer detail lives in the
  // live preview below.
  const roleSelectOptions = useMemo(
    () =>
      roles.map((r) => ({
        value: r.id,
        label: (
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate">{r.name}</span>
            {r.isSystem ? (
              <Badge
                variant="secondary"
                className="shrink-0 px-1.5 py-0 font-normal text-[10px]"
              >
                {t('users.form.system')}
              </Badge>
            ) : null}
          </span>
        ),
      })),
    [roles, t]
  )

  return (
    <div className="surface space-y-4 p-5">
      <div className="space-y-1">
        <p className="text-eyebrow">{t('users.form.accessEyebrow')}</p>
        <p className="text-muted-foreground text-sm">
          {t('users.form.accessDesc')}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <div className="space-y-3">
          <FormSelect
            name="role_id"
            label={t('users.form.role')}
            requiredMark
            icon={<ShieldCheck />}
            options={roleSelectOptions}
            placeholder={t('users.form.rolePlaceholder')}
          />
          <RolePreview roles={roles} />
        </div>

        {/*
          Date-only on the wire (`yyyy-MM-dd`), so the picker is put in string
          mode rather than handing back a `Date` — an expiry is a calendar day,
          and a local-midnight `Date` run through `toISOString()` lands on the
          previous day west of UTC.
        */}
        <FormDatePicker
          name="role_expires_at"
          valueFormat="yyyy-MM-dd"
          label={
            <>
              {t('users.form.roleExpires')} <Optional />
            </>
          }
          hint={t('users.form.roleExpiresHint')}
          placeholder={t('users.form.roleExpiresPlaceholder')}
          icon={<CalendarClock />}
          minDate={startOfToday()}
          captionLayout="dropdown"
          clearable
          clearLabel={t('users.form.roleExpiresClear')}
          className="sm:w-56"
        />
      </div>
    </div>
  )
}
