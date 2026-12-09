import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { useMatrixLabels } from '../hooks/use-matrix-labels'
import { ACTIONS } from '../model/permission-map'
import {
  columnPairs,
  countIn,
  type MatrixArea,
  rowCodes,
  rowPairs,
  setArea,
  setCell,
  toggleMany,
} from '../model/roles.rules'
import { MatrixHead, ROW, ROW_WITH_ALL } from './permission-view'

type Codes = ReadonlySet<string>

/**
 * The editable matrix: a column header toggles the column, an area band selects / clears
 * the area, the last column toggles the row. Rules (view goes with every action) live in
 * `roles.rules.ts`.
 */
export function PermissionEditor({
  matrix,
  codes,
  onChange,
}: {
  matrix: MatrixArea[]
  codes: Codes
  onChange: (next: Set<string>) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.roles.editor',
  })
  const label = useMatrixLabels()
  return (
    <section className="overflow-hidden rounded-lg border bg-card">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b px-4 py-3">
        <h2 className="m-0 font-bold text-base">{k('title')}</h2>
        <span className="text-muted-foreground text-xs">{k('hint')}</span>
      </div>
      <div className="max-h-[620px] overflow-auto">
        <div className="sticky top-0 z-[1]">
          <MatrixHead className={ROW_WITH_ALL}>
            {ACTIONS.map((a) => (
              <button
                key={a}
                type="button"
                aria-label={k('column', { action: label.action(a) })}
                onClick={() =>
                  onChange(toggleMany(codes, columnPairs(matrix, a)))
                }
                className="text-center text-primary hover:underline"
              >
                {label.action(a)}
              </button>
            ))}
            <span className="text-center">{k('allRow')}</span>
          </MatrixHead>
        </div>
        {matrix.map((area) => (
          <div key={area.key}>
            <div className="flex min-w-[712px] flex-wrap items-center gap-2 border-b bg-muted/40 px-3 py-1.5">
              <span className="font-semibold">{label.area(area.key)}</span>
              <span className="text-muted-foreground text-xs tabular-nums">
                {countIn(area.codes, codes)}/{area.codes.length}
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onChange(setArea(codes, area, true))}
              >
                {k('selectAll')}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onChange(setArea(codes, area, false))}
              >
                {k('clear')}
              </Button>
            </div>
            {area.rows.map((row) => (
              <div key={row.key} className={cn(ROW, ROW_WITH_ALL)}>
                <span className="px-3 text-sm">{label.row(row)}</span>
                {ACTIONS.map((a) => {
                  const code = row.cells[a]
                  return code ? (
                    <Checkbox
                      key={a}
                      className="mx-auto"
                      aria-label={`${label.action(a)} — ${label.row(row)}`}
                      checked={codes.has(code)}
                      onCheckedChange={(v) =>
                        onChange(setCell(codes, row, a, v === true))
                      }
                    />
                  ) : (
                    <span
                      key={a}
                      className="text-center text-muted-foreground"
                      aria-hidden
                    >
                      ·
                    </span>
                  )
                })}
                <Checkbox
                  className="mx-auto"
                  aria-label={k('rowAll', { row: label.row(row) })}
                  checked={rowCodes(row).every((c) => codes.has(c))}
                  onCheckedChange={() =>
                    onChange(toggleMany(codes, rowPairs(row)))
                  }
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
