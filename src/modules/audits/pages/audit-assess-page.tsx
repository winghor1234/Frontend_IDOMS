import { Link, useParams } from '@tanstack/react-router'
import { Loader2, Send, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useCan } from '@/core/permissions/permission-hooks'
import { Banner } from '@/modules/common/components/banner'
import { ConfirmDialog } from '@/modules/common/components/confirm-dialog'
import { Card, Meter } from '@/modules/common/components/panel'
import { SaveBar } from '@/modules/common/components/save-bar'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useAudit } from '../api/queries'
import { AuditLocked } from '../components/audit-locked'
import { CriterionMark } from '../components/criterion-mark'
import { BAR } from '../components/overview-cards'
import { VerdictChip } from '../components/verdict-chip'
import { type Assessment, useAssessment } from '../hooks/use-assessment'
import { useEvidenceUpload } from '../hooks/use-evidence-upload'
import { byCategory, weightOf } from '../model/audit.rules'
import type { AuditDetail } from '../model/types'

/** `/audits/$auditId/assess` (design `Aud_Assess`). */
export function AuditAssessPage() {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.assess',
  })
  const canManage = useCan('audits.manage')
  const { auditId } = useParams({ from: '/_app/audits/$auditId/assess' })
  const audit = useAudit(auditId)
  if (!canManage) return <AuditLocked />
  if (!audit.data) return <LoadingState />
  if (audit.data.status !== 'OPEN')
    return (
      <EmptyState
        title={k('alreadySent')}
        action={
          <Button asChild>
            <Link to="/audits/$auditId" params={{ auditId }}>
              {k('backToAudit')}
            </Link>
          </Button>
        }
      />
    )
  return <Assess a={audit.data} />
}

function Assess({ a }: { a: AuditDetail }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const s = useAssessment(a)
  const up = useEvidenceUpload(a.id)
  const [confirming, setConfirming] = useState(false)
  const filesOf = (itemId: string) =>
    a.evidence.filter((e) => e.item_id === itemId).length
  const problemText = !s.problem
    ? ''
    : s.problem.kind === 'open'
      ? k('assess.openN', { n: s.problem.n })
      : k('assess.notesFor', { codes: s.problem.codes })

  return (
    <div className="space-y-5 pb-24">
      <PageHeader
        title={k('assess.title')}
        description={k('assess.description', {
          business: a.business.name,
          code: a.code,
        })}
      />
      {s.tried && s.problem && (
        <Banner tone="bad" icon={TriangleAlert}>
          {problemText}
        </Banner>
      )}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          {byCategory(s.items).map((g) => (
            <section
              key={g.category}
              className="overflow-hidden rounded-lg border bg-card"
            >
              <header className="flex items-center gap-2 px-4 py-3">
                <h2 className="m-0 font-semibold text-base">
                  {k(`category.${g.category}`)}
                </h2>
                <span className="ml-auto text-muted-foreground text-sm">
                  {k('assess.groupNote', {
                    done: g.items.filter((i) => i.result).length,
                    n: g.items.length,
                    w: weightOf(g.items),
                  })}
                </span>
              </header>
              {g.items.map((i) => (
                <CriterionMark
                  key={i.id}
                  item={i}
                  s={s}
                  files={filesOf(i.id)}
                  upload={{
                    busy: up.busy(i.id),
                    onFiles: (files) => up.upload(files, i.id),
                  }}
                />
              ))}
            </section>
          ))}
        </div>
        <LivePanel a={a} s={s} />
      </div>
      <SaveBar
        status={
          s.live.complete
            ? k('assess.complete')
            : k('assess.left', { n: a.items.length - s.live.done })
        }
        ready={s.live.complete}
      >
        <Button asChild variant="ghost">
          <Link to="/audits/$auditId" params={{ auditId: a.id }}>
            {k('form.cancel')}
          </Link>
        </Button>
        <Button variant="outline" disabled={s.busy} onClick={s.saveDraft}>
          {k('form.saveDraft')}
        </Button>
        <Button
          disabled={s.busy}
          onClick={() => s.ask() && setConfirming(true)}
        >
          {s.busy ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <Send className="mr-2 size-4" />
          )}
          {k('assess.send')}
        </Button>
      </SaveBar>
      <ConfirmDialog
        open={confirming}
        title={k('assess.confirmTitle')}
        text={k('assess.confirmText')}
        confirm={k('assess.confirm')}
        busy={s.busy}
        onCancel={() => setConfirming(false)}
        onConfirm={s.submit}
      >
        <dl className="m-0 grid grid-cols-[9rem_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-muted-foreground">{k('form.sumBusiness')}</dt>
          <dd className="m-0">{a.business.name}</dd>
          <dt className="text-muted-foreground">{k('detail.score')}</dt>
          <dd className="m-0">{s.live.score} / 100</dd>
          <dt className="text-muted-foreground">{k('assess.result')}</dt>
          <dd className="m-0">{k(`verdict.${s.live.tab}`)}</dd>
          <dt className="text-muted-foreground">
            {k('assess.findingsToOpen')}
          </dt>
          <dd className="m-0">
            {k('assess.findingsN', { n: s.findingsToOpen })}
          </dd>
        </dl>
      </ConfirmDialog>
    </div>
  )
}

/** ຄະແນນປັດຈຸບັນ + ຄວາມຄືບໜ້າ (sticky). */
function LivePanel({ a, s }: { a: AuditDetail; s: Assessment }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const why = !s.live.complete
    ? k('assess.whyPartial')
    : s.live.mustFail.length
      ? k('assess.whyMust', { codes: s.live.mustFail.join(', ') })
      : k('assess.whyOk')
  return (
    <aside className="space-y-4 lg:sticky lg:top-3">
      <Card title={k('assess.live')}>
        <div role="status" aria-live="polite" className="space-y-2">
          <div className="flex items-baseline gap-1">
            <b className="text-4xl tabular-nums">{s.live.score}</b>
            <span className="text-muted-foreground">/ 100</span>
          </div>
          <Meter
            pct={s.live.score}
            className={BAR[s.live.tab === 'WAIT' ? 'OK' : s.live.tab]}
          />
          <VerdictChip tab={s.live.tab} />
          <p className="m-0 text-muted-foreground text-sm">{why}</p>
        </div>
      </Card>
      <Card title={k('assess.progress')}>
        <p className="m-0 mb-2 text-sm">
          {k('assess.doneOf', { done: s.live.done, n: a.items.length })}
        </p>
        <Meter
          pct={
            a.items.length
              ? Math.round((s.live.done / a.items.length) * 100)
              : 0
          }
          className="bg-primary"
        />
        <dl className="m-0 mt-3 grid grid-cols-[1fr_auto] gap-y-1 text-sm">
          <dt>{k('mark.PASS')}</dt>
          <dd className="m-0 tabular-nums">{s.live.count('PASS')}</dd>
          <dt>{k('mark.PARTIAL')}</dt>
          <dd className="m-0 tabular-nums">{s.live.count('PARTIAL')}</dd>
          <dt>{k('mark.FAIL')}</dt>
          <dd className="m-0 tabular-nums">{s.live.count('FAIL')}</dd>
          <dt>
            {k('assess.prevScore', { year: a.previous?.year ?? a.year - 1 })}
          </dt>
          <dd className="m-0 tabular-nums">
            {a.previous?.score == null ? '—' : `${a.previous.score}%`}
          </dd>
        </dl>
      </Card>
    </aside>
  )
}
