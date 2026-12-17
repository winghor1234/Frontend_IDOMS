import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useDebounce } from '@/core/hooks/use-debounce'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { useRecipientsQuery } from '../api/queries'

/** "ເລືອກເອງ": search the businesses and tick the ones to write to. */
export function RecipientPicker({
  selected,
  onToggle,
}: {
  selected: readonly string[]
  onToggle: (companyId: string) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.messaging.compose',
  })
  const [q, setQ] = useState('')
  const search = useDebounce(q, 300)
  const list = useRecipientsQuery({ audience: 'PICK', q: search || undefined })
  const items = list.data?.items ?? []
  return (
    <div className="space-y-2">
      <SearchInput value={q} onChange={setQ} placeholder={k('pickSearch')} />
      <ul className="m-0 max-h-64 list-none overflow-y-auto rounded-md border p-0">
        {items.length === 0 && !list.isLoading && (
          <li className="px-3 py-2 text-muted-foreground text-sm">
            {k('pickEmpty')}
          </li>
        )}
        {items.map((b) => (
          <li key={b.company_id} className="border-b last:border-b-0">
            <label
              htmlFor={`pick-${b.company_id}`}
              className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm"
            >
              <Checkbox
                id={`pick-${b.company_id}`}
                checked={selected.includes(b.company_id)}
                onCheckedChange={() => onToggle(b.company_id)}
              />
              <span className="flex-1">{b.name}</span>
              <small className="text-muted-foreground">
                {b.phone || b.email || k('noPhone')}
              </small>
            </label>
          </li>
        ))}
      </ul>
    </div>
  )
}
