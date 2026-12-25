import { Link, useNavigate, useParams } from '@tanstack/react-router'
import {
  Building2,
  ExternalLink,
  ListChecks,
  type LucideIcon,
  Pencil,
  Users,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DetailTitle } from '@/modules/common/components/detail-title'
import { dmy } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { useBranch } from '../api/queries'
import { BranchStatusChip, MainChip } from '../components/branch-chips'
import { ManagersCard } from '../components/managers-card'
import { useBranchActions } from '../hooks/use-branch-actions'
import { mapLink, placeLine } from '../model/branches.rules'
import type { BranchDetail } from '../model/types'

/** One branch (design `Br` detail): facts, contact, heads and what belongs to it. */
export function BranchDetailPage() {
  const { branchId } = useParams({ from: '/_app/branches/$branchId/' })
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.branches' })
  const navigate = useNavigate()
  const actions = useBranchActions(() => navigate({ to: '/branches' }))
  const { data: b, isLoading } = useBranch(branchId)

  if (!b)
    return isLoading ? null : (
      <p className="text-muted-foreground">{t('modules.common.loadError')}</p>
    )

  return (
    <div className="space-y-5">
      <DetailTitle
        listTo="/branches"
        listLabel={k('nav')}
        current={b.name}
        backLabel={k('back')}
        title={
          <>
            {b.name}
            {b.is_main && <MainChip />}
            <BranchStatusChip active={b.is_active} />
          </>
        }
        sub={
          <>
            <span className="font-mono">{b.code}</span> · {k(`type.${b.type}`)}
            {b.area ? ` · ${b.area}` : ''}
          </>
        }
        actions={
          <>
            {!b.is_main && (
              <>
                <Button
                  variant="outline"
                  disabled={actions.busy}
                  onClick={() => actions.askMain(b)}
                >
                  {k('makeMain')}
                </Button>
                <Button
                  variant="outline"
                  className="border-destructive text-destructive hover:text-destructive"
                  disabled={actions.busy}
                  onClick={() => actions.askToggle(b)}
                >
                  {k(b.is_active ? 'deactivate' : 'activate')}
                </Button>
              </>
            )}
            <Button asChild>
              <Link to="/branches/$branchId/edit" params={{ branchId: b.id }}>
                <Pencil className="mr-2 size-4" />
                {k('edit')}
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <BasicCard branch={b} />
          <ContactCard branch={b} />
        </div>
        <aside className="space-y-4">
          <ManagersCard branch={b} />
          <InBranchCard branch={b} />
        </aside>
      </div>
      {actions.dialog}
    </div>
  )
}

/** A titled card holding a definition list. */
function FactsCard({
  title,
  facts,
}: {
  title: string
  facts: Array<[string, React.ReactNode]>
}) {
  return (
    <section className="rounded-lg border bg-card">
      <h3 className="m-0 border-b px-4 py-3 font-bold text-sm">{title}</h3>
      <dl className="m-0 grid gap-x-4 gap-y-2 px-4 py-3 text-sm sm:grid-cols-[200px_1fr]">
        {facts.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="m-0">{value || '—'}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function BasicCard({ branch: b }: { branch: BranchDetail }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.branches' })
  return (
    <FactsCard
      title={k('detail.basic')}
      facts={[
        [k('detail.name'), b.name],
        [
          k('detail.code'),
          <span key="code" className="font-mono">
            {b.code}
          </span>,
        ],
        [k('detail.type'), k(`type.${b.type}`)],
        [k('detail.area'), b.area],
        [
          k('detail.intake'),
          k(b.accepts_intake && b.is_active ? 'detail.yes' : 'detail.no'),
        ],
        [
          k('detail.updated'),
          `${dmy(b.updated_at)}${b.updated_by_name ? ` · ${b.updated_by_name}` : ''}`,
        ],
      ]}
    />
  )
}

function ContactCard({ branch: b }: { branch: BranchDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.branches.detail',
  })
  const pin =
    b.latitude && b.longitude ? (
      <span className="flex flex-wrap items-center gap-2">
        <span className="tabular-nums">
          {b.latitude}, {b.longitude}
        </span>
        <a
          href={mapLink(b.latitude, b.longitude)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-primary hover:underline"
        >
          {k('openMap')}
          <ExternalLink aria-hidden className="size-3.5" />
        </a>
      </span>
    ) : (
      k('noPin')
    )
  return (
    <FactsCard
      title={k('contact')}
      facts={[
        [
          k('phone'),
          <span key="phone" className="tabular-nums">
            {b.phone}
          </span>,
        ],
        [k('email'), b.email],
        [k('address'), b.address],
        [k('place'), placeLine(b)],
        [k('gps'), pin],
      ]}
    />
  )
}

/** What belongs to the branch, each linking to its list. */
function InBranchCard({ branch: b }: { branch: BranchDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.branches.detail',
  })
  const rows: Array<[LucideIcon, string, number, string]> = [
    [Users, k('members'), b.usage.members, '/platform/users'],
    [Building2, k('companies'), b.usage.companies, '/projects'],
    [ListChecks, k('obligations'), b.open_obligations, '/obligations'],
  ]
  return (
    <section className="overflow-hidden rounded-lg border bg-card">
      <h3 className="m-0 border-b px-4 py-3 font-bold text-sm">
        {k('inBranch')}
      </h3>
      {rows.map(([Icon, label, n, to]) => (
        <Link
          key={label}
          to={to}
          className="flex items-center gap-2 border-b px-4 py-2.5 text-sm last:border-b-0 hover:bg-muted/50"
        >
          <Icon aria-hidden className="size-4 text-muted-foreground" />
          <span className="grow">{label}</span>
          <b className="tabular-nums">{n}</b>
        </Link>
      ))}
    </section>
  )
}
