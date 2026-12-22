import { Link } from '@tanstack/react-router'
import { AlertTriangle, CheckCircle2, Link2, Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Banner } from '@/modules/common/components/banner'
import { Chip } from '@/modules/common/components/status-chip'
import type { DuplicateHit } from '@/modules/companies/model/types'
import { Button } from '@/shared/components/ui/button'
import { ProjectStatusChip } from './project-status-chip'

/**
 * Step 2 of registration (design `Biz` reg2): companies that look like the one searched, or a
 * green "no duplicates". "ເຊື່ອມກັບຂໍ້ມູນເກົ່າ" adds a project to that company; a company whose
 * TIN matches cannot be created again.
 */
export function DuplicateHits({
  hits,
  onLink,
  onCreate,
  onBack,
}: {
  hits: DuplicateHit[]
  onLink: (hit: DuplicateHit) => void
  onCreate: () => void
  onBack: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.register',
  })
  const tinTaken = hits.some((h) => h.match === 'TIN')

  return (
    <div className="max-w-3xl space-y-3">
      {hits.length ? (
        <Banner tone="warn" icon={AlertTriangle}>
          <b>{k('found', { count: hits.length })}</b> {k('checkFirst')}
        </Banner>
      ) : (
        <Banner tone="ok" icon={CheckCircle2}>
          {k('noHits')}
        </Banner>
      )}
      {hits.map((h) =>
        h.other_branch ? (
          <OtherBranchCard key={h.id} hit={h} />
        ) : (
          <HitCard key={h.id} hit={h} onLink={() => onLink(h)} />
        )
      )}
      {tinTaken && <p className="m-0 text-red-600 text-sm">{k('tinBlocks')}</p>}
      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="outline" onClick={onBack}>
          {k('back')}
        </Button>
        <Button
          variant={hits.length ? 'outline' : 'default'}
          disabled={tinTaken}
          onClick={onCreate}
        >
          {hits.length ? k('notSame') : k('continue')}
        </Button>
      </div>
    </div>
  )
}

/** A match registered under another branch: who and where only (branch data scope). */
function OtherBranchCard({ hit: h }: { hit: DuplicateHit }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.register',
  })
  return (
    <section className="rounded-lg border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <h3 className="m-0 font-semibold text-base">{h.name}</h3>
        <Chip tone="warn">
          {h.match === 'TIN' ? k('matchTin') : k('matchName')}
        </Chip>
      </header>
      <div className="space-y-2 px-4 py-3 text-sm">
        <p className="m-0">
          {t('modules.common.tin')} <b className="tabular-nums">{h.tin}</b>
        </p>
        <p className="m-0 text-muted-foreground">
          {k('otherBranch', { branch: h.branch?.name ?? k('anotherBranch') })}
        </p>
      </div>
    </section>
  )
}

function HitCard({
  hit: h,
  onLink,
}: {
  hit: DuplicateHit
  onLink: () => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.register',
  })
  const c = h.primary_contact
  const place = [h.address, h.village, h.district, h.province]
    .filter(Boolean)
    .join(', ')
  return (
    <section className="rounded-lg border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <h3 className="m-0 font-semibold text-base">{h.name}</h3>
        <Chip tone="warn">
          {h.match === 'TIN' ? k('matchTin') : k('matchName')}
        </Chip>
      </header>
      <div className="space-y-3 px-4 py-3">
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">{t('modules.common.tin')}</dt>
          <dd className="m-0 tabular-nums">{h.tin}</dd>
          <dt className="text-muted-foreground">{k('contact')}</dt>
          <dd className="m-0">
            {c ? [c.full_name, c.phone].filter(Boolean).join(' · ') : '—'}
          </dd>
          <dt className="text-muted-foreground">{k('address')}</dt>
          <dd className="m-0">{place || '—'}</dd>
        </dl>
        {h.projects.length > 0 && (
          <ul className="m-0 list-none space-y-1.5 p-0">
            {h.projects.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center gap-2 rounded-md border bg-background px-3 py-1.5 text-sm"
              >
                <span className="font-mono text-xs">{p.code}</span>
                <span className="min-w-0 flex-1 truncate">{p.name}</span>
                <ProjectStatusChip status={p.status} />
                {p.status !== 'CLOSED' && (
                  <Button asChild size="sm" variant="ghost">
                    <Link
                      to="/projects/$projectId/edit"
                      params={{ projectId: p.id }}
                    >
                      <Pencil aria-hidden className="mr-1.5 size-3.5" />
                      {k('edit')}
                    </Link>
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <footer className="flex flex-wrap justify-end gap-2 border-t px-4 py-3">
        <Button asChild variant="outline">
          <Link to="/projects" search={{ q: h.tin }}>
            {k('view')}
          </Link>
        </Button>
        <Button onClick={onLink}>
          <Link2 aria-hidden className="mr-1.5 size-4" />
          {k('link')}
        </Button>
      </footer>
    </section>
  )
}
