import { useTranslation } from 'react-i18next'

import { Chip } from '@/modules/common/components/status-chip'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { type ErrorLine, hintIsInline, whoOf } from '../model/imports.rules'
import type { RowError } from '../model/types'

const STATE_TONE = { wrong: 'bad', fixed: 'ok', skipped: 'muted' } as const

/** "ກວດຂໍ້ມູນ" table: one line per problem — the file's value, why, a fix box and "ຂ້າມ". */
export function ErrorTable({
  lines,
  editable,
  onFix,
  onSkip,
}: {
  lines: ErrorLine[]
  editable: boolean
  onFix: (rowNo: number, field: string, value: string) => void
  onSkip: (rowNo: number, ignored: boolean) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  // only a changed value is sent (each fix re-checks the whole file)
  const save = (l: ErrorLine, value: string) => {
    const v = value.trim()
    if (v !== (l.row.data[l.field] ?? '')) onFix(l.row.row_no, l.field, v)
  }
  const reason = (e: RowError) => k(`error.${e.code}`, { hint: e.hint ?? '' })
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left">
          <tr>
            <th className="px-3 py-2 font-medium">{k('validate.row')}</th>
            <th className="px-3 py-2 font-medium">{k('validate.column')}</th>
            <th className="px-3 py-2 font-medium">{k('validate.value')}</th>
            <th className="px-3 py-2 font-medium">{k('validate.reason')}</th>
            <th className="w-56 px-3 py-2 font-medium">{k('validate.fix')}</th>
            <th className="px-3 py-2 font-medium">{k('validate.state')}</th>
            {editable && <th className="px-3 py-2" />}
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.key} className="border-t align-top">
              <td className="px-3 py-2 tabular-nums">{l.row.row_no}</td>
              <td className="px-3 py-2">
                <strong className="block">{k(`fields.${l.field}`)}</strong>
                <span className="text-muted-foreground text-xs">
                  {whoOf(l.row.data)}
                </span>
              </td>
              <td className="px-3 py-2 font-mono text-xs">
                {l.value || k('validate.empty')}
              </td>
              <td className="px-3 py-2">
                {l.error ? reason(l.error) : '—'}
                {l.error?.hint && !hintIsInline(l.error.code) && (
                  <span className="block text-muted-foreground text-xs">
                    {k('validate.suggest', { value: l.error.hint })}
                  </span>
                )}
              </td>
              <td className="px-3 py-2">
                {editable && l.state !== 'skipped' ? (
                  <Input
                    // a new value from the server (after a recheck) resets the box
                    key={l.row.data[l.field] ?? ''}
                    aria-label={`${k('validate.fix')} ${k(`fields.${l.field}`)} ${l.row.row_no}`}
                    defaultValue={l.row.data[l.field] ?? ''}
                    onBlur={(e) => save(l, e.currentTarget.value)}
                    onKeyDown={(e) =>
                      e.key === 'Enter' && e.currentTarget.blur()
                    }
                  />
                ) : (
                  (l.row.data[l.field] ?? '')
                )}
              </td>
              <td className="px-3 py-2">
                <Chip tone={STATE_TONE[l.state]}>
                  {k(`validate.${l.state}`)}
                </Chip>
              </td>
              {editable && (
                <td className="px-3 py-2">
                  {l.state !== 'fixed' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onSkip(l.row.row_no, !l.row.ignored)}
                    >
                      {l.row.ignored
                        ? k('validate.unskip')
                        : k('validate.skip')}
                    </Button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
