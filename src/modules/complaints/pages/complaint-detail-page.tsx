import { Link, useNavigate, useParams, useSearch } from '@tanstack/react-router'
import { CheckCircle2, Pencil, Printer } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Banner } from '@/modules/common/components/banner'
import { ConfirmDialog } from '@/modules/common/components/confirm-dialog'
import { CountTabs } from '@/modules/common/components/count-tabs'
import { DetailTitle } from '@/modules/common/components/detail-title'
import { ReasonDialog } from '@/modules/common/components/reason-dialog'
import { Stepper } from '@/modules/common/components/stepper'
import { SummaryStrip } from '@/modules/common/components/summary-strip'
import { dmy } from '@/modules/common/model/constants'
import { EmptyState } from '@/shared/components/states/empty-state'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import { useComplaint } from '../api/queries'
import { AssignDialog } from '../components/assign-dialog'
import { BusinessSearch } from '../components/business-search'
import { DueText, StatusChip } from '../components/complaint-chips'
import { ComplaintDoc } from '../components/complaint-doc'
import { DetailAside } from '../components/detail-aside'
import {
  EntriesTab,
  FilesTab,
  HistoryTab,
  InfoTab,
  ResolutionTab,
} from '../components/detail-tabs'
import { EntryDialog } from '../components/entry-dialog'
import { FormDialog } from '../components/form-dialog'
import { NextStepCard } from '../components/next-step-card'
import { ResolveDialog } from '../components/resolve-dialog'
import { WhoDialog } from '../components/who-dialog'
import { useAbilities } from '../hooks/use-abilities'
import { useComplaintActions } from '../hooks/use-complaint-actions'
import { actionsFor, stepIndex } from '../model/complaint.rules'
import {
  type ComplaintDetail,
  DETAIL_TABS,
  type DetailTab,
} from '../model/types'

const STEPS = [
  'NEW',
  'RECEIVED',
  'REVIEWING',
  'ASSIGNED',
  'INVESTIGATING',
  'RESOLVED',
  'CLOSED',
] as const

/** One complaint (design `Cmp_Detail`): step bar, next step, facts, tabs, complainant / business / officer. */
export function ComplaintDetailPage() {
  const { t } = useTranslation()
  const { complaintId } = useParams({ from: '/_app/complaints/$complaintId/' })
  const q = useComplaint(complaintId)
  if (q.isLoading) return <LoadingState />
  if (!q.data)
    return (
      <EmptyState
        title={t('modules.common.loadError')}
        action={
          <Button onClick={() => q.refetch()}>
            {t('modules.common.retry')}
          </Button>
        }
      />
    )
  return <Detail c={q.data} />
}

function Detail({ c }: { c: ComplaintDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const search = useSearch({ from: '/_app/complaints/$complaintId/' })
  const navigate = useNavigate({ from: '/complaints/$complaintId/' })
  const tab: DetailTab = search.tab ?? 'info'
  const abilities = useAbilities()
  const can = actionsFor(c.status, abilities)
  const act = useComplaintActions(c)
  const [closeNote, setCloseNote] = useState('')
  const counts: Record<DetailTab, number | undefined> = {
    info: undefined,
    inv: c.entries.length,
    files: c.files.length,
    res: undefined,
    log: c.history.length,
  }

  return (
    <div className="space-y-5">
      <div className="space-y-4 print:hidden">
        <DetailTitle
          listTo="/complaints/list"
          listLabel={k('title')}
          current={c.code}
          backLabel={k('title')}
          title={
            <>
              {c.title}
              <StatusChip status={c.status} />
            </>
          }
          sub={k('detail.sub', {
            code: c.code,
            category: k(`category.${c.category}`),
            date: dmy(c.received_date),
            channel: k(`channel.${c.channel}`),
          })}
          actions={
            <>
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="mr-2 size-4" />
                {k('detail.print')}
              </Button>
              {can.edit && (
                <Button asChild variant="outline">
                  <Link
                    to="/complaints/$complaintId/edit"
                    params={{ complaintId: c.id }}
                  >
                    <Pencil className="mr-2 size-4" />
                    {k('detail.edit')}
                  </Link>
                </Button>
              )}
            </>
          }
        />
        {search.done === 'created' && (
          <Banner tone="ok" icon={CheckCircle2}>
            {k('detail.created', { code: c.code })}
          </Banner>
        )}
        <Stepper
          steps={STEPS.map((s) => k(`detail.steps.${s}`))}
          current={stepIndex(c.status)}
        />
        <NextStepCard status={c.status} can={can} act={act} />
        <SummaryStrip
          cells={[
            { label: k('detail.strip.code'), value: c.code },
            {
              label: k('detail.strip.priority'),
              value: k(`priority.${c.priority}`),
            },
            { label: k('detail.strip.received'), value: dmy(c.received_date) },
            { label: k('detail.strip.due'), value: dmy(c.due_date) },
            { label: k('detail.strip.time'), value: <DueText c={c} /> },
            {
              label: k('detail.strip.officer'),
              value: c.officer?.name ?? k('unassigned'),
            },
          ]}
        />
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section className="overflow-hidden rounded-lg border bg-card">
            <CountTabs
              label={k('title')}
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
            {tab === 'info' && <InfoTab c={c} />}
            {tab === 'inv' && (
              <EntriesTab
                c={c}
                canAdd={can.investigate}
                onAdd={() => act.open('entry')}
              />
            )}
            {tab === 'files' && (
              <FilesTab
                c={c}
                canAttach={can.attach}
                busy={act.uploading}
                onFiles={act.upload}
              />
            )}
            {tab === 'res' && <ResolutionTab c={c} />}
            {tab === 'log' && <HistoryTab c={c} />}
          </section>
          <DetailAside
            c={c}
            canLink={can.edit}
            canReassign={can.reassign}
            onWho={() => act.open('who')}
            onLink={() => act.open('link')}
            onReassign={() => act.open('assign')}
          />
        </div>
      </div>
      <ComplaintDoc c={c} />

      <AssignDialog
        open={act.dialog === 'assign'}
        ids={[c.id]}
        target={`${c.code} · ${c.title}`}
        current={c.officer?.id}
        onClose={act.close}
      />
      <EntryDialog
        open={act.dialog === 'entry'}
        busy={act.busy}
        onCancel={act.close}
        onSave={async (v) => {
          const ok = await act.addEntry(v)
          if (ok)
            navigate({ search: (s) => ({ ...s, tab: 'inv' }), replace: true })
          return ok
        }}
      />
      {act.dialog === 'resolve' && (
        <ResolveDialog
          open
          c={c}
          busy={act.busy}
          onCancel={act.close}
          onSave={async (v) => {
            if (await act.resolve(v))
              navigate({ search: (s) => ({ ...s, tab: 'res' }), replace: true })
          }}
        />
      )}
      <ReasonDialog
        open={act.dialog === 'reject'}
        danger
        title={k('dialog.rejectTitle', { code: c.code })}
        text={k('dialog.rejectText')}
        label={`${k('dialog.reason')} *`}
        confirm={k('dialog.rejectBtn')}
        busy={act.busy}
        onCancel={act.close}
        onConfirm={act.reject}
      />
      <ConfirmDialog
        open={act.dialog === 'close'}
        title={k('dialog.closeTitle', { code: c.code })}
        text={k('dialog.closeText')}
        confirm={k('dialog.closeBtn')}
        busy={act.busy}
        onCancel={act.close}
        onConfirm={async () => {
          if (await act.closeCase(closeNote.trim() || null)) setCloseNote('')
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="close-note" className="font-semibold">
            {k('dialog.closeNote')}
          </Label>
          <Textarea
            id="close-note"
            rows={3}
            placeholder={k('dialog.closeNoteHint')}
            value={closeNote}
            onChange={(e) => setCloseNote(e.target.value)}
          />
        </div>
      </ConfirmDialog>
      <FormDialog
        open={act.dialog === 'link'}
        title={k('dialog.linkTitle')}
        onCancel={act.close}
      >
        <BusinessSearch
          action={k('dialog.link')}
          busy={act.busy}
          onPick={(b) => act.link(b.project_id)}
        />
      </FormDialog>
      <WhoDialog open={act.dialog === 'who'} c={c} onClose={act.close} />
    </div>
  )
}
