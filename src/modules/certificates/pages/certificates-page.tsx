import { Link, useNavigate } from '@tanstack/react-router'
import { FileSpreadsheet, Loader2, Printer } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import {
  ListToolbar,
  SearchInput,
  SortSelect,
} from '@/modules/common/components/list-toolbar'
import {
  filterAndSort,
  useListControls,
} from '@/modules/common/hooks/use-list-controls'
import { dmy, kip } from '@/modules/common/model/constants'
import { PageHeader } from '@/shared/components/layout/page-header'
import { Button } from '@/shared/components/ui/button'
import {
  useCertificateAction,
  useCertificatesQuery,
  useCertificatesReadyQuery,
} from '../api/queries'
import { CertificateStatusChip } from '../components/certificate-doc'
import { exportCertificates } from '../model/export'
import {
  CERTIFICATE_SORT_FIELDS,
  type Certificate,
  type CertificateSortField,
} from '../model/types'

const row =
  'grid grid-cols-1 items-center gap-2 border-b px-4 py-3 last:border-b-0 sm:grid-cols-[1fr_auto_auto]'

/** ໃບຢັ້ງຢືນ — prototype `certV`: ready to issue, waiting for the head, and issued. */
export function CertificatesPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.certificates',
  })
  const canIssue = useCan('certificates.issue')
  const navigate = useNavigate()
  const list = useListControls<CertificateSortField>('created_at')
  const ready = useCertificatesReadyQuery()
  const pending = useCertificatesQuery({
    ...list.query,
    status: 'PENDING_SIGN',
    limit: 100,
  })
  const issued = useCertificatesQuery({
    ...list.query,
    status: 'ISSUED',
    limit: 100,
  })
  const revoked = useCertificatesQuery({
    ...list.query,
    status: 'REVOKED',
    limit: 20,
  })
  // The ready list has no search/sort API: filter it here. A ready item has no certificate
  // dates yet, so both date sorts use the day the obligation closed.
  const readyItems = filterAndSort(
    ready.data?.items ?? [],
    list.query,
    (o) => `${o.company.name} ${o.code} ${o.project.code}`,
    {
      created_at: (o) => o.closed_at ?? '',
      signed_at: (o) => o.closed_at ?? '',
      amount: (o) => Number(o.amount),
      code: (o) => o.code,
      company_name: (o) => o.company.name,
    }
  )
  const act = useCertificateAction()
  const [exporting, setExporting] = useState(false)

  async function issue(obligationId: string) {
    try {
      const c = await act.mutateAsync({ kind: 'issue', obligationId })
      toast.success(k('prepared', { code: c.code }))
      navigate({
        to: '/certificates/$certificateId',
        params: { certificateId: c.id },
      })
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  async function exportXlsx() {
    setExporting(true)
    try {
      await exportCertificates(k)
    } catch (e) {
      toast.error(errorText(e, k('exportFailed')))
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="print-area space-y-6">
      <PageHeader
        title={k('title')}
        description={k('description')}
        actions={
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button variant="outline" onClick={exportXlsx} disabled={exporting}>
              {exporting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="mr-2 h-4 w-4" />
              )}
              {k('exportExcel')}
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="mr-2 h-4 w-4" />
              {k('print')}
            </Button>
          </div>
        }
      />

      <div className="print:hidden">
        <ListToolbar>
          <SearchInput
            value={list.search}
            onChange={list.setSearch}
            placeholder={k('search')}
          />
          <SortSelect
            sort={list.sort}
            order={list.order}
            options={CERTIFICATE_SORT_FIELDS.map((f) => ({
              value: f,
              label: k(`sort.${f}`),
            }))}
            onSort={list.setSort}
            onOrder={list.setOrder}
          />
        </ListToolbar>
      </div>

      <Section title={k('ready')} count={readyItems.length}>
        {readyItems.length ? (
          readyItems.map((o) => (
            <div key={o.id} className={row}>
              <div>
                <b>{o.company.name}</b>
                <small className="block text-muted-foreground">
                  {o.code} · {o.type}
                  {o.closed_at
                    ? ` · ${k('closedOn', { date: dmy(o.closed_at.slice(0, 10)) })}`
                    : ''}
                </small>
              </div>
              <b className="text-primary">{kip(o.amount)}</b>
              {canIssue ? (
                <Button
                  className="print:hidden"
                  disabled={act.isPending}
                  onClick={() => issue(o.id)}
                >
                  {k('issue')}
                </Button>
              ) : (
                <Button asChild variant="outline" className="print:hidden">
                  <Link
                    to="/obligations/$obligationId"
                    params={{ obligationId: o.id }}
                  >
                    {k('viewObligation')}
                  </Link>
                </Button>
              )}
            </div>
          ))
        ) : (
          <Empty text={k('readyEmpty')} />
        )}
      </Section>

      <Section title={k('pending')} count={pending.data?.total}>
        {pending.data?.items.length ? (
          pending.data.items.map((c) => <CertRow key={c.id} c={c} />)
        ) : (
          <Empty text={k('pendingEmpty')} />
        )}
      </Section>

      <Section title={k('issued')} count={issued.data?.total}>
        {issued.data?.items.length ? (
          issued.data.items.map((c) => <CertRow key={c.id} c={c} />)
        ) : (
          <Empty text={k('issuedEmpty')} />
        )}
      </Section>

      {!!revoked.data?.items.length && (
        <Section title={k('revoked')} count={revoked.data.total}>
          {revoked.data.items.map((c) => (
            <CertRow key={c.id} c={c} />
          ))}
        </Section>
      )}
    </div>
  )
}

function Section({
  title,
  count,
  children,
}: {
  title: string
  count?: number
  children: React.ReactNode
}) {
  return (
    <section className="space-y-3">
      <h2 className="m-0 font-bold text-lg">
        {title}
        {count ? (
          <span className="ml-2 text-muted-foreground text-sm">({count})</span>
        ) : null}
      </h2>
      <div className="overflow-hidden rounded-xl border bg-card">
        {children}
      </div>
    </section>
  )
}

function Empty({ text }: { text: string }) {
  return <div className="p-6 text-center text-muted-foreground">{text}</div>
}

function CertRow({ c }: { c: Certificate }) {
  const { t } = useTranslation()
  return (
    <div className={row}>
      <div>
        <b>{c.code}</b> <CertificateStatusChip status={c.status} />
        <small className="block text-muted-foreground">
          {c.company.name} · {c.obligation?.code ?? c.project.code} ·{' '}
          {dmy((c.signed_at ?? c.created_at).slice(0, 10))}
        </small>
      </div>
      <b className="text-primary">{kip(c.amount)}</b>
      <Button asChild variant="outline" className="print:hidden">
        <Link
          to="/certificates/$certificateId"
          params={{ certificateId: c.id }}
        >
          {t('modules.certificates.view')}
        </Link>
      </Button>
    </div>
  )
}
