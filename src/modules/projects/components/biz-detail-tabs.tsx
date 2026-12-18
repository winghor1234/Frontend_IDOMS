import { Link } from '@tanstack/react-router'
import { MapPinOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useCan } from '@/core/permissions/permission-hooks'
import { useOpenFile } from '@/modules/common/hooks/use-open-file'
import { dmy, kip } from '@/modules/common/model/constants'
import { ObligationStatusChip } from '@/modules/obligations/components/obligation-status-chip'
import type { ObligationListItem } from '@/modules/obligations/model/types'
import { Button } from '@/shared/components/ui/button'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/shared/components/ui/tabs'
import { useProjectHistory } from '../api/queries'
import type { ProjectDetail } from '../model/types'
import { AuditRecords, ComplaintRecords } from './biz-detail-records'
import { PinPreview } from './biz-map'

type Facts = Array<[string, React.ReactNode]>

/** Overview · obligations · documents · audits · complaints · location · history (design `Biz` detail tabs). */
export function BizDetailTabs({
  p,
  obligations,
}: {
  p: ProjectDetail
  obligations: ObligationListItem[]
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.detail.tab',
  })
  const canAudits = useCan('audits.read')
  const canComplaints = useCan('complaints.read')
  return (
    <Tabs defaultValue="overview" className="min-w-0">
      <TabsList className="flex-wrap">
        <TabsTrigger value="overview">{k('overview')}</TabsTrigger>
        <TabsTrigger value="obligations">
          {k('obligations')} <Count n={obligations.length} />
        </TabsTrigger>
        <TabsTrigger value="documents">
          {k('documents')} <Count n={p.documents.length} />
        </TabsTrigger>
        {canAudits && <TabsTrigger value="audits">{k('audits')}</TabsTrigger>}
        {canComplaints && (
          <TabsTrigger value="complaints">
            {k('complaints')} <Count n={p.open_complaints} />
          </TabsTrigger>
        )}
        <TabsTrigger value="location">{k('location')}</TabsTrigger>
        <TabsTrigger value="history">{k('history')}</TabsTrigger>
      </TabsList>
      <TabsContent value="overview" className="space-y-4">
        <Overview p={p} />
      </TabsContent>
      <TabsContent value="obligations">
        <ObligationList items={obligations} />
      </TabsContent>
      <TabsContent value="documents">
        <DocumentList p={p} />
      </TabsContent>
      {canAudits && (
        <TabsContent value="audits">
          <AuditRecords projectId={p.id} />
        </TabsContent>
      )}
      {canComplaints && (
        <TabsContent value="complaints">
          <ComplaintRecords projectId={p.id} />
        </TabsContent>
      )}
      <TabsContent value="location">
        <Location p={p} />
      </TabsContent>
      <TabsContent value="history">
        <History p={p} />
      </TabsContent>
    </Tabs>
  )
}

function Count({ n }: { n: number }) {
  return (
    <span className="ml-1 rounded-full bg-muted px-1.5 text-muted-foreground text-xs tabular-nums">
      {n}
    </span>
  )
}

function Panel({
  title,
  children,
}: {
  title?: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-lg border bg-card p-4">
      {title && <h2 className="mt-0 mb-3 font-bold text-sm">{title}</h2>}
      {children}
    </section>
  )
}

function FactList({ rows }: { rows: Facts }) {
  return (
    <dl className="m-0 grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-muted-foreground text-xs">{label}</dt>
          <dd className="m-0">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}

function Overview({ p }: { p: ProjectDetail }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.detail',
  })
  const lic = (type: string) => p.licenses.find((l) => l.type === type)
  const business = lic('BUSINESS_LICENSE')
  const basic: Facts = [
    [k('nameLo'), p.company.name],
    [k('nameEn'), p.company.name_en],
    [t('modules.common.tin'), p.company.tin],
    [k('sector'), t(`modules.projects.sector.${p.sector}`)],
    [k('project'), `${p.code} · ${p.name}`],
    [
      k('capacity'),
      p.capacity_value &&
        `${Number(p.capacity_value).toLocaleString('en-US')} ${p.capacity_unit ? t(`modules.projects.unit.${p.capacity_unit}`) : ''}`,
    ],
  ]
  const legal: Facts = [
    ['CA / MOU', lic('CA_MOU')?.number],
    ['ECC', lic('ECC')?.number],
    [
      k('license'),
      business &&
        `${business.number} · ${dmy(business.issued_date)} – ${dmy(business.expiry_date)}`,
    ],
    [k('conditions'), p.special_conditions],
  ]
  return (
    <>
      <Panel title={t('modules.projects.sections.basic.title')}>
        <FactList rows={basic} />
      </Panel>
      <Panel title={t('modules.projects.sections.legal.title')}>
        <FactList rows={legal} />
      </Panel>
    </>
  )
}

function ObligationList({ items }: { items: ObligationListItem[] }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.detail',
  })
  if (!items.length) return <Panel>{k('noObligations')}</Panel>
  return (
    <Panel>
      <ul className="m-0 list-none divide-y p-0">
        {items.map((o) => (
          <li
            key={o.id}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm"
          >
            <span className="min-w-0 flex-1">
              <Link
                to="/obligations/$obligationId"
                params={{ obligationId: o.id }}
                className="font-semibold text-primary hover:underline"
              >
                {o.code}
              </Link>{' '}
              · {o.type.name}
              <span className="block text-muted-foreground text-xs">
                {k('due', { date: dmy(o.due_date) })}
              </span>
            </span>
            <ObligationStatusChip status={o.status} />
            <b className="w-36 text-right tabular-nums">{kip(o.amount)}</b>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function DocumentList({ p }: { p: ProjectDetail }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.detail',
  })
  const open = useOpenFile()
  return (
    <Panel>
      {p.documents.length === 0 && (
        <p className="mt-0 text-muted-foreground text-sm">{k('noDocuments')}</p>
      )}
      <ul className="m-0 list-none divide-y p-0">
        {p.documents.map((d) => (
          <li key={d.id} className="flex items-center gap-3 py-2.5 text-sm">
            <span className="min-w-0 flex-1">
              <b className="block">
                {t(`modules.projects.docs.${d.doc_type}`)}
              </b>
              <span className="text-muted-foreground text-xs">
                {d.title ?? d.filename} · {dmy(d.created_at)}
              </span>
            </span>
            <Button size="sm" variant="outline" onClick={() => open(d.file_id)}>
              {k('view')}
            </Button>
          </li>
        ))}
      </ul>
      {p.editable && (
        <Button asChild size="sm" variant="outline" className="mt-3">
          <Link
            to="/projects/$projectId/edit"
            params={{ projectId: p.id }}
            search={{ sec: 'documents' }}
          >
            {k('upload')}
          </Link>
        </Button>
      )}
    </Panel>
  )
}

function Location({ p }: { p: ProjectDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.detail',
  })
  const lat = Number(p.latitude)
  const lng = Number(p.longitude)
  const pinned = p.latitude !== null && p.longitude !== null
  return (
    <Panel>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px]">
        {pinned ? (
          <PinPreview lat={lat} lng={lng} />
        ) : (
          <div className="flex h-72 flex-col items-center justify-center gap-2 rounded-md border border-dashed text-muted-foreground text-sm">
            <MapPinOff aria-hidden className="size-5" />
            {k('noPin')}
          </div>
        )}
        <dl className="m-0 space-y-2 text-sm">
          {(
            [
              [k('province'), p.province],
              [k('district'), p.district],
              [k('village'), p.village],
              [k('address'), p.address],
              [k('gps'), pinned ? `${p.latitude}, ${p.longitude}` : null],
            ] as Facts
          ).map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted-foreground text-xs">{label}</dt>
              <dd className="m-0">{value || '—'}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Panel>
  )
}

function History({ p }: { p: ProjectDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.history',
  })
  const { data, isLoading } = useProjectHistory(p.id)
  const items = data?.items ?? []
  if (isLoading) return <Panel>…</Panel>
  if (!items.length) return <Panel>{k('empty')}</Panel>
  return (
    <Panel>
      <ol className="m-0 list-none space-y-3 border-l p-0 pl-4">
        {items.map((h) => (
          <li key={h.id} className="text-sm">
            <b>{k(`action.${h.action}`, { defaultValue: h.action })}</b>{' '}
            {k(`entity.${h.entity}`)}
            {h.fields.length > 0 && (
              <span className="text-muted-foreground">
                {' · '}
                {h.fields
                  .map((f) => k(`field.${f}`, { defaultValue: f }))
                  .join(', ')}
              </span>
            )}
            {h.reason && (
              <span className="block">{k('reason', { reason: h.reason })}</span>
            )}
            <span className="block text-muted-foreground text-xs">
              {h.actor_name ?? k('system')} ·{' '}
              {new Date(h.at).toLocaleString('en-GB')}
            </span>
          </li>
        ))}
      </ol>
    </Panel>
  )
}
