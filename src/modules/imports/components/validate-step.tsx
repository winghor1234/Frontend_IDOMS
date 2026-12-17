import { CheckCircle2, Download, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { CountTabs } from '@/modules/common/components/count-tabs'
import { KpiCard } from '@/modules/common/components/kpi-card'
import { ListPager } from '@/modules/common/components/list-pager'
import { NoResults } from '@/modules/common/components/no-results'
import { Button } from '@/shared/components/ui/button'
import { importsApi } from '../api/client'
import { useImportRows, useRecheck } from '../api/queries'
import { useRowPatch } from '../hooks/use-row-patch'
import { errorLines } from '../model/imports.rules'
import type { Job } from '../model/types'
import { ErrorTable } from './error-table'

const PAGE_SIZE = 50
type Tab = 'open' | 'errors'

/** "ກວດຂໍ້ມູນ": the four tiles, rows still wrong / ever wrong, fix in place, recheck, error report. */
export function ValidateStep({
  job,
  editable,
}: {
  job: Job
  editable: boolean
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  const [tab, setTab] = useState<Tab>('open')
  const [page, setPage] = useState(1)
  const rows = useImportRows(job.id, tab, page, PAGE_SIZE)
  const other = useImportRows(job.id, tab === 'open' ? 'errors' : 'open', 1, 1)
  const total = (v: Tab) => (v === tab ? rows.data?.total : other.data?.total)
  const patch = useRowPatch(job.id)
  const recheck = useRecheck(job.id)
  const c = job.counts

  const runRecheck = () =>
    recheck.mutate(undefined, {
      onSuccess: (j) =>
        toast.success(
          k('validate.rechecked', {
            valid: j.counts.valid,
            invalid: j.counts.invalid,
            dup: j.counts.duplicate,
          })
        ),
      onError: (e) => toast.error(errorText(e, k('actionError'))),
    })
  const report = () =>
    importsApi
      .errorReport(job.id, job.code)
      .catch((e) => toast.error(errorText(e, k('actionError'))))

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        <KpiCard label={k('validate.total')} value={c.total} tone="ink" />
        <KpiCard label={k('validate.valid')} value={c.valid} highlight />
        <KpiCard label={k('validate.invalid')} value={c.invalid} tone="bad" />
        <KpiCard label={k('validate.dup')} value={c.duplicate} tone="warn" />
      </div>
      {c.invalid > 0 ? (
        <Banner tone="warn" icon={RefreshCw}>
          {k('validate.stillWrong')} {k('validate.hint')}
        </Banner>
      ) : (
        <Banner tone="ok" icon={CheckCircle2}>
          {k('validate.allFixed')}
        </Banner>
      )}
      <section className="overflow-hidden rounded-lg border bg-card">
        <CountTabs
          label={k('steps.validate')}
          value={tab}
          onChange={(v) => {
            setTab(v)
            setPage(1)
          }}
          tabs={(['open', 'errors'] as const).map((v) => ({
            value: v,
            label: k(v === 'open' ? 'validate.open' : 'validate.all'),
            count: total(v),
          }))}
        />
        <div className="flex flex-wrap gap-2 p-3">
          <Button variant="outline" size="sm" onClick={report}>
            <Download className="mr-2 size-4" />
            {k('validate.report')}
          </Button>
          {editable && (
            <Button
              variant="outline"
              size="sm"
              disabled={recheck.isPending}
              onClick={runRecheck}
            >
              <RefreshCw className="mr-2 size-4" />
              {k('validate.recheck')}
            </Button>
          )}
        </div>
        {rows.data?.total === 0 ? (
          <NoResults
            icon={CheckCircle2}
            title={k('validate.noneTitle')}
            text={k('validate.noneText')}
          />
        ) : (
          <>
            <ErrorTable
              lines={errorLines(rows.data?.items ?? [], job.mapping)}
              editable={editable}
              onFix={patch.fix}
              onSkip={patch.skip}
            />
            <ListPager
              page={page}
              pageSize={PAGE_SIZE}
              shown={rows.data?.items.length ?? 0}
              total={rows.data?.total ?? 0}
              onPage={setPage}
            />
          </>
        )}
      </section>
    </div>
  )
}
