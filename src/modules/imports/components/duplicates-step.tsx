import { CheckCircle2, Copy } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { ListPager } from '@/modules/common/components/list-pager'
import { Button } from '@/shared/components/ui/button'
import { useAllDuplicates, useImportRows } from '../api/queries'
import { useRowPatch } from '../hooks/use-row-patch'
import type { Job } from '../model/types'
import { DuplicateCard } from './duplicate-card'

const PAGE_SIZE = 20

/** "ຂໍ້ມູນຊ້ຳ": each row that matches a record — skip (default), update or create — and the totals. */
export function DuplicatesStep({
  job,
  editable,
}: {
  job: Job
  editable: boolean
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  const [page, setPage] = useState(1)
  const rows = useImportRows(job.id, 'duplicates', page, PAGE_SIZE)
  const patch = useRowPatch(job.id)
  const all = useAllDuplicates(job.id)
  const setAll = (action: 'SKIP' | 'UPDATE') =>
    all.mutate(action, {
      onError: (e) => toast.error(errorText(e, k('actionError'))),
    })
  const count = job.counts.duplicate

  return (
    <div className="space-y-4">
      {count === 0 ? (
        <Banner tone="ok" icon={CheckCircle2}>
          {k('dups.none')}
        </Banner>
      ) : (
        <>
          <Banner tone="info" icon={Copy}>
            {k('dups.banner', { count })}
          </Banner>
          {editable && (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={all.isPending}
                onClick={() => setAll('SKIP')}
              >
                {k('dups.skipAll')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={all.isPending}
                onClick={() => setAll('UPDATE')}
              >
                {k('dups.updateAll')}
              </Button>
            </div>
          )}
          {(rows.data?.items ?? []).map((r) => (
            <DuplicateCard
              key={r.id}
              row={r}
              type={job.type}
              editable={editable}
              onChoose={(a) => patch.choose(r.row_no, a)}
            />
          ))}
          <div className="rounded-lg border bg-card">
            <ListPager
              page={page}
              pageSize={PAGE_SIZE}
              shown={rows.data?.items.length ?? 0}
              total={rows.data?.total ?? 0}
              onPage={setPage}
            />
          </div>
        </>
      )}
      <p className="m-0 rounded-lg border bg-card px-4 py-3 font-semibold text-sm">
        {k('dups.plan', job.plan)}
      </p>
    </div>
  )
}
