import { useTranslation } from 'react-i18next'
import { dmy, kip } from '@/modules/common/model/constants'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import type { ApprovalDetail } from '../model/types'

type Fact = [label: string, value: string]
type T = (key: string) => string

function obligationFacts(
  o: NonNullable<ApprovalDetail['obligation']>,
  k: T
): Fact[] {
  return [
    [k('obligation'), `${o.code} · ${o.type_name}`],
    [k('company'), `${o.company} · TIN ${o.tin}`],
    [k('project'), `${o.project.code} · ${o.project.name}`],
    [k('period'), `${dmy(o.period_start)} – ${dmy(o.period_end)}`],
    [k('dueDate'), dmy(o.due_date)],
    [k('amount'), kip(o.amount)],
    [k('balance'), kip(o.balance)],
  ]
}

function projectFacts(
  p: NonNullable<ApprovalDetail['project']>,
  t: T,
  k: T
): Fact[] {
  return [
    [k('company'), `${p.company} · TIN ${p.tin}`],
    [k('project'), `${p.code} · ${p.name}`],
    [k('sector'), t(`modules.projects.sector.${p.sector}`)],
    [k('place'), p.place || '—'],
    [k('licenseExpiry'), p.license_expiry ? dmy(p.license_expiry) : '—'],
    [
      k('payment'),
      p.amount && p.frequency
        ? `${kip(p.amount)} · ${t(`modules.projects.schedule.freq.${p.frequency}`)}`
        : '—',
    ],
  ]
}

/** ສະຫຼຸບຄຳຮ້ອງ: the record's key facts, what the company asked for, the submitter's note. */
export function RequestSummaryCard({ detail }: { detail: ApprovalDetail }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvals.summary',
  })
  const { obligation: o, project: p, objection: x } = detail
  const facts: Fact[] = o
    ? obligationFacts(o, k)
    : p
      ? projectFacts(p, t, k)
      : [[k('ref'), detail.request.ref ?? detail.request.entity_id]]
  if (x) {
    facts.push([
      k('objectionType'),
      t(`modules.obligations.objections.types.${x.type}`),
    ])
    if (x.requested_amount)
      facts.push([k('requested'), kip(x.requested_amount)])
    if (x.new_due_date) facts.push([k('newDueDate'), dmy(x.new_due_date)])
  }
  const note = x?.reason ?? detail.note

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{k('title')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <dl className="m-0 grid grid-cols-[minmax(110px,auto)_1fr] gap-x-4 gap-y-2 text-sm">
          {facts.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="m-0 font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <hr />
        <div>
          <span className="font-semibold text-sm">{k('note')}</span>
          <p className="m-0 mt-1 whitespace-pre-line text-sm">
            {note || k('noNote')}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
