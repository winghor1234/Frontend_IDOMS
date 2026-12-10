import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { Check, Eye, History, Inbox } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Banner } from '@/modules/common/components/banner'
import { SimpleSelect } from '@/modules/common/components/field'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { PillButton } from '@/modules/common/components/pills'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { BulkApproveDialog } from '../components/bulk-approve-dialog'
import { QueueTable } from '../components/queue-table'
import { useApprovalQueueView } from '../hooks/use-approval-queue'
import { QUEUE_TYPES, type QueueSearch, type SlaBucket } from '../model/types'

const ALL = 'all'

/** ຄິວອະນຸມັດ (design `Apv` queue): type tabs, search + SLA filter, table, bulk approval. */
export function QueuePage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvals.queue',
  })
  const search = useSearch({ from: '/_app/approvals/' })
  const navigate = useNavigate({ from: '/approvals/' })
  const setSearch = (patch: Partial<QueueSearch>) =>
    navigate({ search: (s) => ({ ...s, ...patch }), replace: true })
  const v = useApprovalQueueView(search)
  const [asking, setAsking] = useState(false)
  const filtered = Boolean(search.q || search.sla || search.tab)

  return (
    <div className="space-y-4">
      <PageHeader
        title={k('title')}
        description={k('description', { count: v.total, late: v.late })}
        actions={
          <Button asChild variant="outline">
            <Link to="/approvals/history">
              <History className="mr-2 size-4" />
              {k('history')}
            </Link>
          </Button>
        }
      />
      {v.viewOnly && (
        <Banner tone="info" icon={Eye}>
          {k('viewOnly')}
        </Banner>
      )}

      <div
        role="tablist"
        aria-label={k('types')}
        className="flex flex-wrap gap-1.5"
      >
        {([ALL, ...QUEUE_TYPES] as const).map((type) => (
          <PillButton
            key={type}
            pressed={(search.tab ?? ALL) === type}
            onClick={() => setSearch({ tab: type === ALL ? undefined : type })}
          >
            {type === ALL ? k('all') : t(`modules.approvals.type.${type}`)} ·{' '}
            {v.counts[type]}
          </PillButton>
        ))}
      </div>

      <section className="overflow-hidden rounded-lg border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <div className="min-w-48 flex-1">
            <SearchInput
              value={search.q ?? ''}
              onChange={(q) => setSearch({ q: q || undefined })}
              placeholder={k('search')}
            />
          </div>
          <div className="w-44">
            <SimpleSelect<SlaBucket | typeof ALL>
              value={search.sla ?? ALL}
              onChange={(sla) =>
                setSearch({ sla: sla === ALL ? undefined : sla })
              }
              options={[
                { value: ALL, label: k('slaAll') },
                { value: 'late', label: k('slaLate') },
                { value: 'today', label: k('slaToday') },
                { value: 'ok', label: k('slaOk') },
              ]}
            />
          </div>
          <span className="ml-auto text-muted-foreground text-sm">
            {k('found', { count: v.rows.length })}
          </span>
        </div>

        {v.picked.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b bg-primary/5 px-4 py-2 text-sm">
            <b>{k('selected', { count: v.picked.length })}</b>
            <Button size="sm" onClick={() => setAsking(true)}>
              <Check className="mr-1 size-4" />
              {k('approveSelected')}
            </Button>
            <Button size="sm" variant="ghost" onClick={v.clear}>
              {k('clearSelection')}
            </Button>
          </div>
        )}

        {v.queue.isLoading ? (
          <LoadingState />
        ) : v.queue.isError ? (
          <EmptyState
            title={t('modules.common.loadError')}
            action={
              <Button onClick={() => v.queue.refetch()}>
                {t('modules.common.retry')}
              </Button>
            }
          />
        ) : v.rows.length ? (
          <>
            <QueueTable
              rows={v.rows}
              selected={v.selected}
              onToggle={v.toggle}
              onToggleAll={v.toggleAll}
            />
            <p className="m-0 flex flex-wrap justify-between gap-2 border-t px-4 py-2.5 text-muted-foreground text-sm">
              <span>{k('shown', { n: v.rows.length, total: v.total })}</span>
              <span>{k('oneByOne')}</span>
            </p>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
            <Inbox aria-hidden className="size-6 text-muted-foreground" />
            <h2 className="m-0 font-bold text-base">{k('empty')}</h2>
            {filtered && (
              <Button
                variant="outline"
                onClick={() =>
                  setSearch({ q: undefined, sla: undefined, tab: undefined })
                }
              >
                {k('clearFilters')}
              </Button>
            )}
          </div>
        )}
      </section>

      <BulkApproveDialog
        open={asking}
        items={v.picked}
        busy={v.busy}
        onCancel={() => setAsking(false)}
        onConfirm={async () => {
          await v.approvePicked()
          setAsking(false)
        }}
      />
    </div>
  )
}
