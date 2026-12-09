import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { USER_TABS, type UserStats, type UserTab } from '../model/types'

const COUNT: Record<UserTab, keyof UserStats> = {
  all: 'total',
  active: 'active',
  pending: 'pending',
  inactive: 'inactive',
  suspended: 'suspended',
}

/** ທັງໝົດ / ໃຊ້ງານ / ລໍດຳເນີນການ / ປິດໃຊ້ງານ / ຖືກລະງັບ — each with its count. */
export function UserTabs({
  stats,
  value,
  onChange,
}: {
  stats: UserStats | undefined
  value: UserTab
  onChange: (tab: UserTab) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.users' })
  return (
    <fieldset
      aria-label={k('tabsLabel')}
      className="m-0 flex flex-wrap gap-1 border-b px-3"
    >
      {USER_TABS.map((tab) => (
        <button
          key={tab}
          type="button"
          aria-pressed={value === tab}
          onClick={() => onChange(tab)}
          className={cn(
            '-mb-px border-transparent border-b-2 px-3 py-2.5 font-medium text-muted-foreground text-sm',
            'aria-pressed:border-primary aria-pressed:text-foreground'
          )}
        >
          {k(`tab.${tab}`)}
          <span className="ml-1.5 rounded-full bg-muted px-1.5 text-xs tabular-nums">
            {stats ? stats[COUNT[tab]] : '—'}
          </span>
        </button>
      ))}
    </fieldset>
  )
}
