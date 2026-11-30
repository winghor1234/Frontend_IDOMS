/**
 * House chart rules, shared by every Recharts usage in the app — each paid for once already:
 * colours come from `var(--chart-N)` / `var(--color-<key>)` and never a hex literal, and a
 * `ChartTooltip` needs the literal `active={false} payload={[]}` because its props are
 * `Partial<>` and TS wants both. Promoted from the usage module's `chart-shared.ts`.
 */

export const CHART_CLASS = 'aspect-auto h-[280px] w-full'
export const AXIS = { tickLine: false, axisLine: false, tickMargin: 8 } as const
export const MARGIN = { top: 8, right: 8, bottom: 0, left: 0 } as const
