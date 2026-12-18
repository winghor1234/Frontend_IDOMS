import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useDebounce } from '@/core/hooks/use-debounce'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { Button } from '@/shared/components/ui/button'
import { useComplaintOptions } from '../api/queries'
import type { ComplaintBusiness } from '../model/types'

const SHOWN = 4

/** Search a business by name / TIN and pick one (the form's section 3 and the link dialog). */
export function BusinessSearch({
  action,
  busy,
  onPick,
}: {
  action: string
  busy?: boolean
  onPick: (b: ComplaintBusiness) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const [q, setQ] = useState('')
  const hits =
    useComplaintOptions(useDebounce(q.trim(), 300)).data?.businesses ?? []
  return (
    <div className="space-y-2">
      <SearchInput
        value={q}
        onChange={setQ}
        placeholder={k('form.searchBusiness')}
      />
      {hits.length === 0 ? (
        <p className="m-0 text-muted-foreground text-sm">
          {k('dialog.noBusiness')}
        </p>
      ) : (
        hits.slice(0, SHOWN).map((b) => (
          <div
            key={b.project_id}
            className="flex items-center gap-3 rounded-md border px-3 py-2"
          >
            <span className="min-w-0 flex-1">
              <b className="block truncate text-sm">{b.name}</b>
              <small className="text-muted-foreground">
                TIN {b.tin}
                {b.province && ` · ${b.province}`}
              </small>
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => onPick(b)}
            >
              {action}
            </Button>
          </div>
        ))
      )}
    </div>
  )
}
