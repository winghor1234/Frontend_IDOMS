import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import {
  type ChartMode,
  type Group,
  millions,
  SEGMENTS,
  widthOf,
} from '../model/report.rules'
import type { GroupBy } from '../model/types'
import { SEGMENT_BG } from './segment'

/** Horizontal stacked bars by sector or province; a group name drills into it. */
export function GroupChart({
  mode,
  groups,
  by,
  onBy,
  onDrill,
}: {
  mode: ChartMode
  groups: Group[]
  by: GroupBy
  onBy: (by: GroupBy) => void
  onDrill: (key: string) => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  const segs = SEGMENTS[mode]
  const max = Math.max(0, ...groups.map((g) => g.total))
  const nameOf = (key: string) =>
    by === 'sector'
      ? t(`modules.projects.sector.${key}`)
      : key || k('chart.notSet')
  const amountOf = (sum: number) =>
    mode === 'comp'
      ? k('chart.unitBiz', { n: sum })
      : mode === 'ntf'
        ? k('chart.unitTimes', { n: sum })
        : k('chart.unitMillion', { n: millions(sum) })

  return (
    <section className="rounded-lg border bg-card">
      <header className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
        <h2 className="m-0 font-semibold text-base">{k(`chart.${mode}`)}</h2>
        <fieldset
          aria-label={k('chart.groupBy')}
          className="m-0 ml-auto flex gap-1 rounded-md border p-0.5"
        >
          {(['sector', 'province'] as const).map((b) => (
            <button
              key={b}
              type="button"
              aria-pressed={by === b}
              onClick={() => onBy(b)}
              className="rounded px-2.5 py-1 text-muted-foreground text-sm aria-pressed:bg-muted aria-pressed:font-semibold aria-pressed:text-foreground"
            >
              {k(b === 'sector' ? 'chart.bySector' : 'chart.byProvince')}
            </button>
          ))}
        </fieldset>
      </header>
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap gap-4 text-muted-foreground text-sm">
          {segs.map((s) => (
            <span key={s.key} className="flex items-center gap-1.5">
              <i
                aria-hidden
                className={cn(
                  'inline-block size-2.5 rounded-sm',
                  SEGMENT_BG[s.tone]
                )}
              />
              {k(`legend.${s.key}`)}
            </span>
          ))}
        </div>
        {groups.map((g) => (
          <div
            key={g.key}
            className="grid grid-cols-[10rem_1fr_7rem] items-center gap-3 text-sm"
          >
            <button
              type="button"
              className="truncate text-left text-primary hover:underline"
              aria-label={k('chart.drill', { name: nameOf(g.key) })}
              onClick={() => onDrill(g.key)}
            >
              {nameOf(g.key)}
            </button>
            <div
              role="img"
              aria-label={`${nameOf(g.key)}: ${segs.map((s, i) => `${k(`legend.${s.key}`)} ${g.parts[i] ?? 0}`).join(', ')}`}
              className="flex h-3 overflow-hidden rounded-full bg-muted"
            >
              {segs.map((s, i) => (
                <div
                  key={s.key}
                  className={SEGMENT_BG[s.tone]}
                  style={{ width: `${widthOf(g.parts[i] ?? 0, max)}%` }}
                />
              ))}
            </div>
            <span className="text-right tabular-nums">{amountOf(g.total)}</span>
          </div>
        ))}
        <p className="m-0 text-muted-foreground text-xs">{k('chart.hint')}</p>
      </div>
    </section>
  )
}
