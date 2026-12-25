import { Link, useNavigate, useParams, useSearch } from '@tanstack/react-router'
import {
  CheckCircle2,
  ClipboardCheck,
  Pencil,
  Printer,
  RotateCcw,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { CountTabs } from '@/modules/common/components/count-tabs'
import { DetailTitle } from '@/modules/common/components/detail-title'
import { ReasonDialog } from '@/modules/common/components/reason-dialog'
import { SummaryStrip } from '@/modules/common/components/summary-strip'
import { dmy } from '@/modules/common/model/constants'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { auditsApi } from '../api/client'
import { useAudit, useAuditWrite } from '../api/queries'
import { AuditAside } from '../components/audit-aside'
import { AuditDoc } from '../components/audit-doc'
import { AuditLog } from '../components/audit-log'
import { AuditResults } from '../components/audit-results'
import { CompareTable } from '../components/compare-table'
import { EvidenceList } from '../components/evidence-list'
import { FindingsList } from '../components/findings-list'
import { VerdictChip } from '../components/verdict-chip'
import { scoreDelta } from '../model/audit.rules'
import {
  type AuditDetail,
  DETAIL_TABS,
  type DetailTab,
  type Finding,
} from '../model/types'

/** One audit (design `Aud_Detail`): score strip, tabs (criteria, findings, evidence, compare, log), team. */
export function AuditDetailPage() {
  const { t } = useTranslation()
  const { auditId } = useParams({ from: '/_app/audits/$auditId/' })
  const audit = useAudit(auditId)
  if (audit.isLoading) return <LoadingState />
  if (!audit.data)
    return (
      <EmptyState
        title={t('modules.common.loadError')}
        action={
          <Button onClick={() => audit.refetch()}>
            {t('modules.common.retry')}
          </Button>
        }
      />
    )
  return <Detail a={audit.data} />
}

function Detail({ a }: { a: AuditDetail }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const search = useSearch({ from: '/_app/audits/$auditId/' })
  const navigate = useNavigate({ from: '/audits/$auditId/' })
  const tab: DetailTab = search.tab ?? 'crit'
  const canManage = useCan('audits.manage')
  const [reopening, setReopening] = useState(false)
  const reopen = useAuditWrite((reason: string) =>
    auditsApi.reopen(a.id, reason)
  )
  const resolve = useAuditWrite((f: Finding) =>
    auditsApi.resolveFinding(a.id, f.id)
  )
  const sent = a.status === 'SUBMITTED'
  const count = (m: string) => a.items.filter((i) => i.result === m).length
  const delta = scoreDelta(a.score, a.previous?.score ?? null)

  useEffect(() => {
    if (search.print) window.print()
  }, [search.print])

  const run = async <T,>(p: Promise<T>, ok: string) => {
    try {
      await p
      toast.success(ok)
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }
  const counts: Record<DetailTab, number | undefined> = {
    crit: a.items.length,
    find: a.findings.length,
    evid: a.evidence.length,
    cmp: undefined,
    log: undefined,
  }

  return (
    <div className="space-y-5">
      <div className="space-y-4 print:hidden">
        <DetailTitle
          listTo="/audits/list"
          listLabel={k('list.title')}
          current={a.code}
          backLabel={k('list.title')}
          title={
            <>
              {a.business.name}
              <VerdictChip tab={a.tab} />
            </>
          }
          sub={k('detail.sub', {
            code: a.code,
            type: k(`type.${a.type}`),
            year: a.year,
            place: a.business.province ?? '',
          })}
          actions={
            <>
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="mr-2 size-4" />
                {k('detail.print')}
              </Button>
              {canManage && (
                <>
                  <Button asChild variant="outline">
                    <Link to="/audits/$auditId/edit" params={{ auditId: a.id }}>
                      <Pencil className="mr-2 size-4" />
                      {k('detail.edit')}
                    </Link>
                  </Button>
                  {sent ? (
                    <Button onClick={() => setReopening(true)}>
                      <RotateCcw className="mr-2 size-4" />
                      {k('detail.reassess')}
                    </Button>
                  ) : (
                    <Button asChild>
                      <Link
                        to="/audits/$auditId/assess"
                        params={{ auditId: a.id }}
                      >
                        <ClipboardCheck className="mr-2 size-4" />
                        {k('detail.assess')}
                      </Link>
                    </Button>
                  )}
                </>
              )}
            </>
          }
        />
        {search.done && (
          <Banner tone="ok" icon={CheckCircle2}>
            {search.done === 'submitted'
              ? k('detail.justSubmitted', {
                  score: a.score ?? 0,
                  verdict: k(`verdict.${a.tab}`),
                })
              : k('detail.justCreated', { code: a.code })}{' '}
            {search.done === 'submitted' && (
              <Link to="/messaging/new" className="font-semibold underline">
                {k('detail.tellBusiness')}
              </Link>
            )}
          </Banner>
        )}
        <SummaryStrip
          cells={[
            {
              label: k('detail.score'),
              value: a.score === null ? '—' : `${a.score}%`,
            },
            {
              label: k('detail.vsPrev', {
                year: a.previous?.year ?? a.year - 1,
              }),
              value:
                delta === null
                  ? '—'
                  : delta > 0
                    ? `▲ +${delta}`
                    : delta < 0
                      ? `▼ ${delta}`
                      : k('compare.same'),
              className:
                delta === null
                  ? ''
                  : delta > 0
                    ? 'text-(--tone-ok)'
                    : delta < 0
                      ? 'text-(--tone-bad)'
                      : '',
            },
            {
              label: k('detail.passed'),
              value: `${count('PASS')} / ${a.items.length}`,
            },
            {
              label: k('detail.partialFail'),
              value: `${count('PARTIAL')} · ${count('FAIL')}`,
            },
            {
              label: k('detail.pending'),
              value: a.items.filter((i) => !i.result).length,
            },
            { label: k('detail.visit'), value: dmy(a.visit_date) },
          ]}
        />
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section className="overflow-hidden rounded-lg border bg-card">
            <CountTabs
              label={k('detail.tabsLabel')}
              value={tab}
              onChange={(v) =>
                navigate({
                  search: (s) => ({
                    ...s,
                    tab: v as DetailTab,
                    done: undefined,
                  }),
                  replace: true,
                })
              }
              tabs={DETAIL_TABS.map((v) => ({
                value: v,
                label: k(`detail.tab.${v}`),
                count: counts[v],
              }))}
            />
            {tab === 'crit' && <AuditResults items={a.items} />}
            {tab === 'find' && (
              <FindingsList
                findings={a.findings}
                canManage={canManage}
                busy={resolve.isPending}
                onResolve={(f) =>
                  run(
                    resolve.mutateAsync(f),
                    k('detail.resolvedToast', { code: f.code })
                  )
                }
              />
            )}
            {tab === 'evid' && (
              <EvidenceList
                auditId={a.id}
                evidence={a.evidence}
                canManage={canManage}
              />
            )}
            {tab === 'cmp' && <CompareTable a={a} />}
            {tab === 'log' && <AuditLog events={a.history} />}
          </section>
          <AuditAside a={a} />
        </div>
      </div>
      <AuditDoc a={a} />
      <ReasonDialog
        open={reopening}
        title={k('detail.reopenTitle')}
        text={k('detail.reopenText')}
        label={k('detail.reopenLabel')}
        confirm={k('detail.reopenConfirm')}
        busy={reopen.isPending}
        onCancel={() => setReopening(false)}
        onConfirm={async (reason) => {
          try {
            await reopen.mutateAsync(reason)
            setReopening(false)
            navigate({
              to: '/audits/$auditId/assess',
              params: { auditId: a.id },
            })
          } catch (e) {
            toast.error(errorText(e, t('modules.common.loadError')))
          }
        }}
      />
    </div>
  )
}
