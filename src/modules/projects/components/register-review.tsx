import { Link } from '@tanstack/react-router'
import { AlertTriangle, CheckCircle2, Send } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '@/core/api/api-error'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { dmy, kip } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { useSubmitProject } from '../api/queries'
import type { ProjectDetail, SectionKey } from '../model/types'
import { SubmitDialog, useRegisterApprovers } from './submit-dialog'

type Row = [label: string, value: string | null | undefined]

/** The review cards (design `Biz` step 4): what will be saved, each with "ແກ້ໄຂ". */
function useReviewCards(p: ProjectDetail) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.review',
  })
  const s = p.schedule
  const c = p.company.primary_contact
  const lic = (type: string) => p.licenses.find((l) => l.type === type)
  const monthly = Number(s?.amount ?? 0)
  const plan = s?.plan_months ?? 1
  const cards: Array<{ title: string; sec: SectionKey; rows: Row[] }> = [
    {
      title: t('modules.projects.sections.basic.title'),
      sec: 'basic',
      rows: [
        [k('name'), p.company.name],
        [t('modules.common.tin'), p.company.tin],
        [k('sector'), t(`modules.projects.sector.${p.sector}`)],
        [
          k('size'),
          p.capacity_value &&
            `${Number(p.capacity_value).toLocaleString('en-US')} ${p.capacity_unit ? t(`modules.projects.unit.${p.capacity_unit}`) : ''}`,
        ],
      ],
    },
    {
      title: k('placeContact'),
      sec: 'location',
      rows: [
        [
          k('place'),
          [p.village, p.district, p.province].filter(Boolean).join(', '),
        ],
        [k('contact'), c?.full_name],
        [k('phoneEmail'), c && [c.phone, c.email].filter(Boolean).join(' · ')],
      ],
    },
    {
      title: t('modules.projects.sections.legal.title'),
      sec: 'legal',
      rows: [
        ['CA / MOU', lic('CA_MOU')?.number],
        ['ECC', lic('ECC')?.number],
        [
          k('licenseEnd'),
          lic('BUSINESS_LICENSE') &&
            dmy(lic('BUSINESS_LICENSE')?.expiry_date ?? null),
        ],
      ],
    },
    {
      title: t('modules.projects.sections.payment.title'),
      sec: 'payment',
      rows: [
        [k('monthly'), monthly ? kip(monthly) : null],
        [
          k('plan'),
          monthly
            ? `${t('modules.projects.schedule.months', { count: plan })} · ${kip(monthly * plan)}`
            : null,
        ],
        [
          k('channel'),
          s?.pay_channel &&
            [
              t(`modules.projects.schedule.channel.${s.pay_channel}`),
              s.bank?.replace('_', ' '),
            ]
              .filter(Boolean)
              .join(' · '),
        ],
        [k('documents'), k('files', { count: p.documents.length })],
      ],
    },
  ]
  return cards
}

/** Step 4 — ກວດທວນ: the summary, "checked against the originals", then "ສົ່ງຂໍອະນຸມັດ" (confirmed). */
export function ReviewStep({
  p,
  onEdit,
  onDone,
}: {
  p: ProjectDetail
  onEdit: (sec: SectionKey) => void
  onDone: () => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.review',
  })
  const cards = useReviewCards(p)
  const submit = useSubmitProject(p.id)
  const [agreed, setAgreed] = useState(false)
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState<string>()
  const missing = p.missing_sections

  async function send() {
    setError(undefined)
    try {
      await submit.mutateAsync(undefined)
      onDone()
    } catch (e) {
      setAsking(false)
      setError(
        e instanceof ApiError && e.code === 'incomplete_sections'
          ? k('incomplete')
          : errorText(e, t('modules.common.loadError'))
      )
    }
  }

  return (
    <div className="max-w-4xl space-y-3">
      {missing.length > 0 && (
        <Banner tone="warn" icon={AlertTriangle}>
          {k('missing', {
            list: missing
              .map((m) => t(`modules.projects.sections.${m}.title`))
              .join(', '),
          })}
        </Banner>
      )}
      {cards.map((c) => (
        <section key={c.title} className="rounded-lg border bg-card">
          <header className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
            <h2 className="m-0 font-semibold text-sm">{c.title}</h2>
            <Button size="sm" variant="ghost" onClick={() => onEdit(c.sec)}>
              {k('edit')}
            </Button>
          </header>
          <dl className="m-0 grid grid-cols-[minmax(140px,auto)_1fr] gap-x-4 gap-y-1.5 px-4 py-3 text-sm">
            {c.rows.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="m-0">{value || '—'}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      <div className="flex items-center gap-2 text-sm">
        <Checkbox
          id="review-agree"
          checked={agreed}
          onCheckedChange={(v) => setAgreed(v === true)}
        />
        <label htmlFor="review-agree">{k('agree')}</label>
      </div>
      {error && (
        <p role="alert" className="m-0 text-red-600 text-sm">
          {error}
        </p>
      )}
      <div className="sticky bottom-0 z-10 flex flex-wrap items-center gap-2 rounded-lg border bg-card px-4 py-3 shadow-sm">
        <span className="mr-auto text-muted-foreground text-sm">
          {k('after')}
        </span>
        <Button variant="outline" onClick={() => onEdit('basic')}>
          {k('back')}
        </Button>
        <Button
          disabled={!agreed || missing.length > 0}
          onClick={() => setAsking(true)}
        >
          <Send aria-hidden className="mr-2 size-4" />
          {k('submit')}
        </Button>
      </div>
      <SubmitDialog
        p={p}
        open={asking}
        busy={submit.isPending}
        onCancel={() => setAsking(false)}
        onConfirm={send}
      />
    </div>
  )
}

/** Step 5 — ສົ່ງຂໍອະນຸມັດແລ້ວ: the request number, who decides, where to go next. */
export function DoneCard({ p }: { p: ProjectDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.review',
  })
  const { who } = useRegisterApprovers()
  const requestId = p.approval?.request_id
  return (
    <section className="flex flex-col items-center gap-2 rounded-lg border bg-card px-4 py-10 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-(--tone-ok-bg) text-(--tone-ok)">
        <CheckCircle2 aria-hidden className="size-7" />
      </span>
      <h2 className="m-0 mt-2 font-bold text-lg">{k('doneTitle')}</h2>
      <p className="m-0 font-semibold">{p.company.name}</p>
      <p className="m-0 text-muted-foreground text-sm">
        {k('doneRequest', { no: requestId ? `#${requestId}` : p.code, who })}
      </p>
      <p className="m-0 text-muted-foreground text-sm">{k('doneText')}</p>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <Button asChild>
          <Link to="/approvals">{k('toQueue')}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/projects/register">{k('another')}</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link to="/projects">{k('toList')}</Link>
        </Button>
      </div>
    </section>
  )
}
