import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { Award, Download, Lock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useDebounce } from '@/core/hooks/use-debounce'
import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { CountTabs } from '@/modules/common/components/count-tabs'
import { ListPager } from '@/modules/common/components/list-pager'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { NoResults } from '@/modules/common/components/no-results'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { certificatesApi } from '../api/client'
import {
  useCertificateSummaryQuery,
  useCertificatesQuery,
  useCertificatesReadyQuery,
} from '../api/queries'
import { IssueDialog } from '../components/issue-dialog'
import { IssuedTable } from '../components/issued-table'
import { ReadyTable } from '../components/ready-table'
import { useIssue } from '../hooks/use-issue'
import type { CertificateListSearch } from '../model/types'

const PAGE_SIZE = 20

/** ໃບຢັ້ງຢືນ (design `Cert` list): ready to issue / issued, search, export. */
export function CertificatesPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.certificates',
  })
  const search = useSearch({ from: '/_app/certificates/' })
  const navigate = useNavigate({ from: '/certificates/' })
  const setSearch = (patch: Partial<CertificateListSearch>) =>
    navigate({
      search: (s) => ({ ...s, page: undefined, ...patch }),
      replace: true,
    })
  const canIssue = useCan('certificates.issue')
  const issue = useIssue()
  const tab = search.tab ?? 'ready'
  const q = useDebounce(search.q ?? '', 300) || undefined
  const page = search.page ?? 1
  const params = { q, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }
  const summary = useCertificateSummaryQuery()
  const ready = useCertificatesReadyQuery(params, tab === 'ready')
  const issued = useCertificatesQuery(params, tab === 'issued')
  const list = tab === 'ready' ? ready : issued
  const total = list.data?.total ?? 0
  const s = summary.data

  const exportRows = () =>
    certificatesApi
      .exportXlsx(tab, q)
      .catch((e) => toast.error(errorText(e, t('modules.common.loadError'))))

  const body = () => {
    if (list.isLoading) return <LoadingState />
    if (list.isError)
      return (
        <EmptyState
          title={t('modules.common.loadError')}
          action={
            <Button onClick={() => list.refetch()}>
              {t('modules.common.retry')}
            </Button>
          }
        />
      )
    if (total === 0)
      return search.q ? (
        <NoResults
          icon={Award}
          title={k('notFoundTitle')}
          text={k('notFound')}
          onClear={() => setSearch({ q: undefined })}
        />
      ) : (
        <NoResults
          icon={Award}
          title={k(tab === 'ready' ? 'emptyReady' : 'emptyIssued')}
          text={k('emptyText')}
          action={
            <Button asChild variant="outline">
              <Link to="/finance/payments">{k('toPayments')}</Link>
            </Button>
          }
        />
      )
    return (
      <>
        {tab === 'ready' ? (
          <ReadyTable
            items={ready.data?.items ?? []}
            canIssue={canIssue}
            onIssue={issue.open}
          />
        ) : (
          <IssuedTable items={issued.data?.items ?? []} />
        )}
        <ListPager
          page={page}
          pageSize={PAGE_SIZE}
          shown={list.data?.items.length ?? 0}
          total={total}
          onPage={(p) =>
            navigate({ search: (x) => ({ ...x, page: p }), replace: true })
          }
        />
      </>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('title')}
        description={k('description')}
        actions={
          <Button variant="outline" onClick={exportRows}>
            <Download className="mr-2 size-4" />
            {k('export')}
          </Button>
        }
      />
      {!canIssue && (
        <Banner tone="info" icon={Lock}>
          {k('readOnly')}
        </Banner>
      )}
      <section className="overflow-hidden rounded-lg border bg-card">
        <CountTabs
          label={k('title')}
          value={tab}
          onChange={(v) =>
            setSearch({ tab: v === 'ready' ? undefined : 'issued' })
          }
          tabs={[
            { value: 'ready', label: k('tab.ready'), count: s?.ready },
            {
              value: 'issued',
              label: k('tab.issued'),
              count: s ? s.issued + s.revoked : undefined,
            },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <div className="min-w-48 flex-1">
            <SearchInput
              value={search.q ?? ''}
              onChange={(v) => setSearch({ q: v || undefined })}
              placeholder={k('search')}
            />
          </div>
          <span className="ml-auto text-muted-foreground text-sm">
            {k('found', { count: total })}
          </span>
        </div>
        {body()}
      </section>
      <IssueDialog
        item={issue.pick}
        busy={issue.busy}
        onCancel={issue.cancel}
        onConfirm={issue.confirm}
      />
    </div>
  )
}
