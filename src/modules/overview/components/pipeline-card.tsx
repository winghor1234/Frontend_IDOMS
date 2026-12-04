import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { STAGE_COLOR } from '@/modules/obligations/components/obligation-status-chip'

const TILE =
  'rounded-xl border bg-background p-3 text-left transition hover:-translate-y-0.5 hover:shadow-(--e2)'

/** Obligations per pipeline stage: a stacked bar and one tile per stage. */
export function PipelineCard({ byStage }: { byStage: number[] | undefined }) {
  const { t } = useTranslation()
  const stages = [1, 2, 3, 4, 5, 6].map((n) => t(`modules.overview.stage${n}`))
  const total = (byStage ?? []).reduce((a, b) => a + b, 0)

  return (
    <section className="rounded-2xl border bg-card p-5 shadow-(--e2)">
      <h2 className="mb-3 font-bold text-base">
        {t('modules.overview.pipeline')}
      </h2>
      <div className="mt-1.5 mb-4.5 flex h-2.5 overflow-hidden rounded-full bg-muted">
        {total > 0 &&
          byStage?.map((n, i) =>
            n ? (
              <i
                key={stages[i]}
                style={{ flex: n, background: STAGE_COLOR[i] }}
              />
            ) : null
          )}
      </div>
      <div className="grid grid-cols-3 gap-2.5 lg:grid-cols-6">
        {stages.map((label, i) => (
          <Link key={label} to="/obligations" className={TILE}>
            <em
              className="mb-2 block size-2 rounded-full"
              style={{ background: STAGE_COLOR[i] }}
            />
            <b className="block font-bold text-2xl text-primary leading-tight">
              {byStage?.[i] ?? '—'}
            </b>
            <span className="text-muted-foreground text-sm">{label}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}

/** A shortcut tile: a number that links to its page. */
export function ShortcutTile({
  to,
  value,
  label,
}: {
  to: string
  value: React.ReactNode
  label: string
}) {
  return (
    <Link to={to} className={TILE}>
      <b className="block font-bold text-2xl text-primary leading-snug tabular-nums">
        {value}
      </b>
      <span className="text-muted-foreground text-sm">{label}</span>
    </Link>
  )
}
