import { Link } from '@tanstack/react-router'
import { AlertTriangle, Bell, Undo2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useCan } from '@/core/permissions/permission-hooks'
import { Banner } from '@/modules/common/components/banner'
import { DetailTitle } from '@/modules/common/components/detail-title'
import { Chip } from '@/modules/common/components/status-chip'
import { SummaryStrip } from '@/modules/common/components/summary-strip'
import { dmy, kip, todayIso } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { dueNote, holderOf, returnEntry } from '../model/detail.rules'
import type { ObligationDetail } from '../model/types'
import { ObligationStatusChip } from './obligation-status-chip'

/** Redesign detail page top: title + status, the banners that need action, the summary bar. */
export function DetailHeader({ o }: { o: ObligationDetail }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.detail',
  })
  const returned = returnEntry(o)
  const note = dueNote(o, todayIso())
  const time = !note
    ? o.closed_at
      ? k('closedOn', { date: dmy(o.closed_at) })
      : '—'
    : note.kind === 'today'
      ? k('dueToday')
      : k(note.kind, { n: note.days })
  const bad = 'text-(--tone-bad)'
  const canNotify = useCan('messaging.send')

  return (
    <div className="space-y-3">
      <DetailTitle
        listTo="/obligations"
        listLabel={k('crumb')}
        current={o.code}
        backLabel={t('modules.obligations.back')}
        title={
          <>
            {o.code} · {o.type.name}
            <ObligationStatusChip status={o.status} />
            {o.auto && (
              <Chip tone="accent">{t('modules.obligations.auto')}</Chip>
            )}
          </>
        }
        sub={
          <>
            <Link
              to="/projects/$projectId"
              params={{ projectId: o.project.id }}
              className="font-medium text-primary"
            >
              {o.company.name}
            </Link>{' '}
            · TIN {o.company.tin} · {dmy(o.period_start)} – {dmy(o.period_end)}
          </>
        }
      />

      {returned && (
        <Banner tone="bad" icon={Undo2}>
          <b>
            {k('returnedBy', { who: returned.actor?.name ?? k('someone') })}
          </b>{' '}
          {returned.note}
        </Banner>
      )}
      {note?.kind === 'late' && (
        <Banner
          tone="bad"
          icon={AlertTriangle}
          action={
            canNotify && (
              <Button asChild size="sm" variant="outline">
                <Link to="/messaging/new" search={{ companies: o.company.id }}>
                  <Bell aria-hidden className="size-4" />
                  {k('notify')}
                </Link>
              </Button>
            )
          }
        >
          {k('lateBanner', { n: note.days, date: dmy(o.due_date) })}
        </Banner>
      )}

      <SummaryStrip
        cells={[
          { label: k('amount'), value: kip(o.amount) },
          { label: k('paid'), value: kip(o.paid_total) },
          {
            label: k('owed'),
            value: kip(o.balance),
            className: Number(o.balance) > 0 ? bad : undefined,
          },
          { label: k('due'), value: dmy(o.due_date) },
          {
            label: k('time'),
            value: time,
            className: note?.kind === 'late' ? bad : undefined,
          },
          { label: k('holder'), value: k(`holderName.${holderOf(o)}`) },
        ]}
      />
    </div>
  )
}
