import {
  Check,
  ChevronDown,
  ChevronRight,
  Dot,
  MinusCircle,
  Search,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { Chip } from '@/modules/common/components/status-chip'
import { Button } from '@/shared/components/ui/button'
import { useMatrixLabels } from '../hooks/use-matrix-labels'
import { ACTIONS } from '../model/permission-map'
import {
  countIn,
  coverage,
  type MatrixArea,
  type MatrixRow,
  rowCodes,
} from '../model/roles.rules'

type Seg = 'all' | 'on' | 'off'
const SEGS: Seg[] = ['all', 'on', 'off']
const COVERAGE_TONE = { none: 'muted', partial: 'info', full: 'ok' } as const

/** Read-only permissions of a role: one accordion per area, search, on / off filter. */
export function PermissionView({
  matrix,
  granted,
}: {
  matrix: MatrixArea[]
  granted: ReadonlySet<string>
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.roles.view',
  })
  const label = useMatrixLabels()
  const [q, setQ] = useState('')
  const [seg, setSeg] = useState<Seg>('all')
  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(matrix.slice(0, 2).map((a) => [a.key, true]))
  )
  const allOpen = matrix.every((a) => open[a.key])
  const needle = q.trim().toLowerCase()
  const has = (r: MatrixRow) => rowCodes(r).some((c) => granted.has(c))
  const view = matrix
    .map((a) => ({
      area: a,
      rows: a.rows.filter(
        (r) =>
          (!needle ||
            `${label.area(a.key)} ${label.row(r)}`
              .toLowerCase()
              .includes(needle)) &&
          (seg === 'all' || has(r) === (seg === 'on'))
      ),
    }))
    .filter((v) => v.rows.length > 0)

  return (
    <section className="h-fit overflow-hidden rounded-lg border bg-card">
      <div className="flex flex-wrap items-center gap-2 border-b p-3">
        <div className="min-w-48 flex-1">
          <SearchInput value={q} onChange={setQ} placeholder={k('search')} />
        </div>
        <fieldset
          aria-label={k('filter')}
          className="m-0 inline-flex rounded-lg border bg-muted/50 p-0.5"
        >
          {SEGS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={seg === s}
              onClick={() => setSeg(s)}
              className="rounded-md px-3 py-1.5 font-medium text-muted-foreground text-sm aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-xs"
            >
              {k(`seg.${s}`)}
            </button>
          ))}
        </fieldset>
        <Button
          size="sm"
          variant="ghost"
          onClick={() =>
            setOpen(Object.fromEntries(matrix.map((a) => [a.key, !allOpen])))
          }
        >
          {k(allOpen ? 'collapseAll' : 'expandAll')}
        </Button>
      </div>

      {view.map(({ area, rows }) => {
        const isOpen = Boolean(needle) || Boolean(open[area.key])
        const n = countIn(area.codes, granted)
        const cov = coverage(n, area.codes.length)
        const Chevron = isOpen ? ChevronDown : ChevronRight
        return (
          <div key={area.key}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen({ ...open, [area.key]: !open[area.key] })}
              className="flex min-h-11 w-full items-center gap-2.5 border-b bg-muted/40 px-4 py-2 text-left"
            >
              <Chevron aria-hidden className="size-4 text-muted-foreground" />
              <span className="grow font-semibold">{label.area(area.key)}</span>
              <span className="text-muted-foreground text-sm tabular-nums">
                {n}/{area.codes.length}
              </span>
              <Chip tone={COVERAGE_TONE[cov]}>{k(`coverage.${cov}`)}</Chip>
            </button>
            {isOpen && (
              <div className="overflow-x-auto">
                <MatrixHead />
                {rows.map((r) => (
                  <div key={r.key} className={ROW}>
                    <span className="px-3 text-sm">{label.row(r)}</span>
                    {ACTIONS.map((a) => (
                      <ViewCell key={a} code={r.cells[a]} granted={granted} />
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}

      {view.length === 0 && (
        <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
          <Search aria-hidden className="size-5 text-muted-foreground" />
          <h2 className="m-0 font-bold text-base">{k('noMatch')}</h2>
          <p className="m-0 text-muted-foreground text-sm">
            {k('noMatchText')}
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-4 px-4 py-3 text-muted-foreground text-xs">
        <span className="flex items-center gap-1">
          <Check aria-hidden className="size-4 text-primary" />
          {k('allowed')}
        </span>
        <span className="flex items-center gap-1">
          <MinusCircle aria-hidden className="size-4" />
          {k('denied')}
        </span>
        <span className="flex items-center gap-1">
          <Dot aria-hidden className="size-4" />
          {k('na')}
        </span>
      </div>
    </section>
  )
}

/** Shared grid of the matrix rows (view and editor): label + one column per action. */
export const ROW =
  'grid min-h-10 min-w-[640px] grid-cols-[minmax(180px,1fr)_repeat(6,72px)] items-center border-b'

/** The editor's extra "all of the row" column. */
export const ROW_WITH_ALL =
  'min-w-[712px] grid-cols-[minmax(180px,1fr)_repeat(7,72px)]'

export function MatrixHead({
  children,
  className,
}: {
  children?: React.ReactNode
  className?: string
}) {
  const label = useMatrixLabels()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.roles' })
  return (
    <div className={cn(ROW, 'bg-muted/60 font-semibold text-xs', className)}>
      <span className="px-3">{k('item')}</span>
      {children ??
        ACTIONS.map((a) => (
          <span key={a} className="text-center">
            {label.action(a)}
          </span>
        ))}
    </div>
  )
}

function ViewCell({
  code,
  granted,
}: {
  code?: string
  granted: ReadonlySet<string>
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.roles.view',
  })
  const cls = 'mx-auto size-4'
  if (!code)
    return (
      <Dot
        role="img"
        aria-label={k('na')}
        className={cn(cls, 'text-muted-foreground')}
      />
    )
  return granted.has(code) ? (
    <Check
      role="img"
      aria-label={k('allowed')}
      className={cn(cls, 'text-primary')}
    />
  ) : (
    <MinusCircle
      role="img"
      aria-label={k('denied')}
      className={cn(cls, 'text-muted-foreground')}
    />
  )
}
