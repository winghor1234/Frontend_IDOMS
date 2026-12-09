import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { inTab } from '../model/roles.rules'
import { ROLE_TABS, type Role, type RoleTab } from '../model/types'

/** ທັງໝົດ / ລະບົບ / ກຳນົດເອງ / ໃຊ້ງານ / ປິດໃຊ້ງານ — each with its count. */
export function RoleTabs({
  roles,
  value,
  onChange,
}: {
  roles: Role[]
  value: RoleTab
  onChange: (tab: RoleTab) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.roles' })
  return (
    <fieldset
      aria-label={k('tabsLabel')}
      className="m-0 flex flex-wrap gap-1 border-b px-3"
    >
      {ROLE_TABS.map((tab) => (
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
            {roles.filter((r) => inTab(r, tab)).length}
          </span>
        </button>
      ))}
    </fieldset>
  )
}
