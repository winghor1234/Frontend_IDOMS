import { Link } from '@tanstack/react-router'
import { CheckCircle2, Download, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { KpiCard } from '@/modules/common/components/kpi-card'
import { ListPager } from '@/modules/common/components/list-pager'
import { dmy } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { importsApi } from '../api/client'
import { useImportRows } from '../api/queries'
import {
  type FailReason,
  failReasonOf,
  NEXT_LINK,
} from '../model/imports.rules'
import type { Job } from '../model/types'

const PAGE_SIZE = 20

/** The finished import: totals, the rows that did not go in and why, and where to go next. */
export function ResultStep({ job }: { job: Job }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  const [page, setPage] = useState(1)
  const failed = useImportRows(
    job.id,
    'failed',
    page,
    PAGE_SIZE,
    job.failed_rows > 0
  )
  const ok = job.result === 'DONE'
  const reason = (r: FailReason): string => {
    if (r.kind === 'changed') return k('resultView.changed')
    if (r.kind === 'commit')
      return k('resultView.commitFailed', { message: r.message })
    const text = r.errors
      .map(
        (e) =>
          `${k(`fields.${e.field}`)}: ${k(`error.${e.code}`, { hint: e.hint ?? '' })}`
      )
      .join(' · ')
    return r.skipped ? k('resultView.skippedByYou', { reason: text }) : text
  }
  const report = () =>
    importsApi
      .errorReport(job.id, job.code)
      .catch((e) => toast.error(errorText(e, k('actionError'))))

  return (
    <div className="space-y-4">
      <Banner
        tone={ok ? 'ok' : 'warn'}
        icon={ok ? CheckCircle2 : TriangleAlert}
      >
        {k('resultView.banner', {
          code: job.code,
          result: k(`result.${job.result ?? 'OPEN'}`),
          file: job.file_name,
          date: dmy(job.imported_at),
        })}
      </Banner>
      <div className="grid gap-3 sm:grid-cols-4">
        <KpiCard
          label={k('resultView.created')}
          value={job.created_rows}
          highlight
        />
        <KpiCard
          label={k('resultView.updated')}
          value={job.updated_rows}
          tone="info"
        />
        <KpiCard
          label={k('resultView.skipped')}
          value={job.skipped_rows}
          tone="ink"
        />
        <KpiCard
          label={k('resultView.failed')}
          value={job.failed_rows}
          tone="bad"
        />
      </div>
      {job.failed_rows > 0 && (
        <section className="overflow-hidden rounded-lg border bg-card">
          <header className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
            <h2 className="m-0 font-semibold text-base">
              {k('resultView.failTitle')}
            </h2>
            <Button
              className="ml-auto"
              variant="outline"
              size="sm"
              onClick={report}
            >
              <Download className="mr-2 size-4" />
              {k('resultView.downloadReport')}
            </Button>
          </header>
          <ul className="m-0 list-none divide-y p-0 text-sm">
            {(failed.data?.items ?? []).map((r) => (
              <li key={r.id} className="flex gap-3 px-4 py-2">
                <span className="w-16 shrink-0 text-muted-foreground">
                  {k('validate.rowN', { n: r.row_no })}
                </span>
                <span>{reason(failReasonOf(r))}</span>
              </li>
            ))}
          </ul>
          <ListPager
            page={page}
            pageSize={PAGE_SIZE}
            shown={failed.data?.items.length ?? 0}
            total={failed.data?.total ?? 0}
            onPage={setPage}
          />
        </section>
      )}
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link to={NEXT_LINK[job.type]}>{k(`resultView.go.${job.type}`)}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/imports/new" search={{ type: job.type }}>
            {k('resultView.another')}
          </Link>
        </Button>
        <Button asChild variant="ghost">
          <Link to="/imports/history">{k('resultView.toHistory')}</Link>
        </Button>
      </div>
    </div>
  )
}
