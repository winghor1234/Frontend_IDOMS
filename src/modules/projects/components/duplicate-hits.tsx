import { Link } from '@tanstack/react-router'
import { Eye, Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Chip } from '@/modules/common/components/status-chip'
import type { DuplicateHit } from '@/modules/companies/model/types'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent } from '@/shared/components/ui/card'
import { ProjectStatusChip } from './project-status-chip'

/**
 * Step 2 of registration: companies that look like the one searched. A duplicate is NOT
 * registered again — the operator edits the existing project (only CLOSED is read-only).
 */
export function DuplicateHits({
  hits,
  onAddProject,
  onNotSame,
  onBack,
}: {
  hits: DuplicateHit[]
  onAddProject: (hit: DuplicateHit) => void
  onNotSame: () => void
  onBack: () => void
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.register',
  })
  const tinTaken = hits.some((h) => h.match === 'TIN')

  return (
    <div className="space-y-3">
      <h2 className="m-0 font-semibold text-base">
        {k('found', { count: hits.length })}
      </h2>
      <p className="m-0 text-muted-foreground text-sm">{k('duplicateHint')}</p>
      {hits.map((h) => (
        <Card
          key={h.id}
          className="border-amber-400 bg-amber-50/60 dark:bg-amber-950/30"
        >
          <CardContent className="space-y-3 pt-6">
            <div className="flex flex-wrap items-center gap-2">
              <b>{h.name}</b>
              <Chip tone={h.match === 'TIN' ? 'bad' : 'warn'}>
                {h.match === 'TIN' ? k('matchTin') : k('matchName')}
              </Chip>
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted-foreground">
                {t('modules.common.tin')}
              </dt>
              <dd className="m-0">{h.tin}</dd>
              <dt className="text-muted-foreground">{k('contact')}</dt>
              <dd className="m-0">
                {h.primary_contact
                  ? `${h.primary_contact.full_name} · ${h.primary_contact.phone ?? ''}`
                  : '—'}
              </dd>
            </dl>
            <ExistingProjects hit={h} onAddProject={() => onAddProject(h)} />
          </CardContent>
        </Card>
      ))}
      {tinTaken && <p className="m-0 text-red-600 text-sm">{k('tinBlocks')}</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={tinTaken} onClick={onNotSame}>
          {k('notSame')}
        </Button>
        <Button variant="outline" onClick={onBack}>
          {t('modules.common.back')}
        </Button>
      </div>
    </div>
  )
}

/** A hit's projects; a company with none left (its drafts were deleted) offers a new one. */
function ExistingProjects({
  hit,
  onAddProject,
}: {
  hit: DuplicateHit
  onAddProject: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.register',
  })

  if (hit.projects.length === 0)
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-muted-foreground text-sm">{k('noProjects')}</span>
        <Button size="sm" onClick={onAddProject}>
          {k('link')}
        </Button>
      </div>
    )

  return (
    <div className="space-y-2">
      <div className="text-muted-foreground text-sm">{k('projects')}</div>
      <ul className="m-0 list-none space-y-2 p-0">
        {hit.projects.map((p) => {
          const editable = p.status !== 'CLOSED'
          const Icon = editable ? Pencil : Eye
          return (
            <li
              key={p.id}
              className="flex flex-wrap items-center gap-2 rounded-md border bg-background px-3 py-2"
            >
              <span className="font-mono text-xs">{p.code}</span>
              <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
              <ProjectStatusChip status={p.status} />
              <Button
                asChild
                size="sm"
                variant={editable ? 'default' : 'outline'}
                title={editable ? undefined : k('lockedHint')}
              >
                <Link to="/projects/$projectId" params={{ projectId: p.id }}>
                  <Icon className="mr-1.5 h-3.5 w-3.5" />
                  {editable ? k('edit') : k('view')}
                </Link>
              </Button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
