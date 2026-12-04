import { useTranslation } from 'react-i18next'

import { kip } from '@/modules/common/model/constants'
import { NO_KEY, type ReportGroupBy, type ReportMoney } from '../model/types'

/** Bar colours of the prototype: received · waiting for finance · still owed. */
const PAID = 'var(--primary)'
const PENDING = '#175cd3'
const OWED = '#e08a2e'

/** Name of a group: sector code → its label; province name as is; `-` → "not set". */
export function useGroupLabel() {
  const { t } = useTranslation()
  return (by: ReportGroupBy, key: string) =>
    key === NO_KEY
      ? t('modules.reports.notSet')
      : by === 'sector'
        ? t(`modules.projects.sector.${key}`, { defaultValue: key })
        : key
}

/** Bar width in % of the biggest total in the list. */
export const widthOf = (total: string, max: number) =>
  (Number(total) / max) * 100

export const maxTotal = (rows: { total: string }[]) =>
  Math.max(...rows.map((r) => Number(r.total)), 1)

/** The prototype's `.seg`: received · waiting · owed. */
export function MoneyBar({ m, width }: { m: ReportMoney; width: number }) {
  const seg = (v: string, bg: string) =>
    Number(v) > 0 ? <i style={{ flex: Number(v), background: bg }} /> : null
  return (
    <div
      className="my-2.5 flex h-2.5 overflow-hidden rounded-full bg-muted"
      style={{ width: `${Math.max(width, 2)}%` }}
    >
      {seg(m.paid, PAID)}
      {seg(m.pending, PENDING)}
      {seg(m.outstanding, OWED)}
    </div>
  )
}

export function Amounts({ m }: { m: ReportMoney }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  return (
    <div className="flex flex-wrap gap-4 text-muted-foreground text-sm">
      <span>
        <b className="text-primary">{kip(m.paid)}</b> {k('paid')}
      </span>
      <span>
        {kip(m.pending)} {k('pending')}
      </span>
      <span>
        {kip(m.outstanding)} {k('outstanding')}
      </span>
    </div>
  )
}

export function Legend({ hint }: { hint: string }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  return (
    <p className="m-0 text-muted-foreground text-sm">
      <span style={{ color: PAID }}>■</span> {k('paid')} &nbsp;
      <span style={{ color: PENDING }}>■</span> {k('pending')} &nbsp;
      <span style={{ color: OWED }}>■</span> {k('outstanding')} · {hint}
    </p>
  )
}
