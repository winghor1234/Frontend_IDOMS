import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { BRANCH_TABS, type BranchList, type BranchTab } from '../model/types'

/** ເປີດໃຊ້ງານ / ປິດໃຊ້ງານ / ທັງໝົດ — each with its count. */
export function BranchTabs({
  counts,
  value,
  onChange,
}: {
  counts: BranchList['counts'] | undefined
  value: BranchTab
  onChange: (tab: BranchTab) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.branches.tabs',
  })
  return (
    <fieldset
      aria-label={k('label')}
      className="m-0 flex flex-wrap gap-1 border-b px-3"
    >
      {BRANCH_TABS.map((tab) => (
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
          {k(tab)}
          <span className="ml-1.5 rounded-full bg-muted px-1.5 text-xs tabular-nums">
            {counts ? counts[tab] : '—'}
          </span>
        </button>
      ))}
    </fieldset>
  )
}
