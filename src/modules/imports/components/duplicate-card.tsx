import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { RadioGroup, RadioGroupItem } from '@/shared/components/ui/radio-group'
import { changed } from '../model/imports.rules'
import type { ImportRow, ImportType, Pair, RowAction } from '../model/types'

/** One duplicate: the record in the system next to the file's row, and skip / update / create. */
export function DuplicateCard({
  row,
  type,
  editable,
  onChoose,
}: {
  row: ImportRow
  type: ImportType
  editable: boolean
  onChoose: (action: RowAction) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  const m = row.match
  if (!m) return null
  const choices: { value: RowAction; ok: boolean; note?: string }[] = [
    { value: 'SKIP', ok: true },
    {
      value: 'UPDATE',
      ok: m.can_update,
      note: m.update_block && k(`dups.block.${m.update_block}`),
    },
    {
      value: 'CREATE',
      ok: m.can_create,
      note: m.can_create ? undefined : k(`dups.note.${type}`),
    },
  ]
  return (
    <article className="rounded-lg border bg-card">
      <header className="flex flex-wrap items-baseline gap-2 border-b px-4 py-2.5">
        <strong>{k('dups.head', { row: row.row_no, title: m.title })}</strong>
        <span className="text-muted-foreground text-sm">
          {k('dups.matches', { key: m.key })}
        </span>
      </header>
      <div className="grid gap-4 p-4 md:grid-cols-[1fr_1fr_16rem]">
        <Values title={k('dups.inSystem')} pairs={m.old} />
        <Values title={k('dups.inFile')} pairs={m.new} old={m.old} />
        <RadioGroup
          value={row.action}
          disabled={!editable}
          onValueChange={(v) => onChoose(v as RowAction)}
          aria-label={k('dups.head', { row: row.row_no, title: m.title })}
        >
          {choices.map((c) => (
            <label
              key={c.value}
              htmlFor={`dup-${row.id}-${c.value}`}
              className={cn(
                'flex items-start gap-2 text-sm',
                !c.ok && 'opacity-60'
              )}
            >
              <RadioGroupItem
                id={`dup-${row.id}-${c.value}`}
                value={c.value}
                disabled={!c.ok}
                className="mt-0.5"
              />
              <span>
                {k(`dups.${c.value.toLowerCase()}`)}
                {c.note && (
                  <span className="block text-muted-foreground text-xs">
                    {c.note}
                  </span>
                )}
              </span>
            </label>
          ))}
        </RadioGroup>
      </div>
    </article>
  )
}

function Values({
  title,
  pairs,
  old,
}: {
  title: string
  pairs: Pair[]
  old?: Pair[]
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.imports.fields',
  })
  return (
    <dl className="m-0 space-y-1 text-sm">
      <dt className="font-semibold text-muted-foreground text-xs">{title}</dt>
      {pairs.map(([key, value]) => (
        <dd
          key={key}
          className={cn(
            'm-0',
            old &&
              changed(old, key, value) &&
              'font-semibold text-(--tone-warn)'
          )}
        >
          <span className="text-muted-foreground">{k(key)}: </span>
          {value || '—'}
        </dd>
      ))}
    </dl>
  )
}
