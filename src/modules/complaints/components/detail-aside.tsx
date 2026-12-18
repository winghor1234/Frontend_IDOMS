import { Link } from '@tanstack/react-router'
import { Link2, Lock, Mail, Phone } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Card } from '@/modules/common/components/panel'
import { Chip } from '@/modules/common/components/status-chip'
import { Button } from '@/shared/components/ui/button'
import { initialOf } from '../model/complaint.rules'
import type { ComplaintDetail } from '../model/types'

/** The aside: complainant (hidden contact when anonymous), the business, the officer. */
export function DetailAside({
  c,
  canLink,
  canReassign,
  onWho,
  onLink,
  onReassign,
}: {
  c: ComplaintDetail
  canLink: boolean
  canReassign: boolean
  onWho: () => void
  onLink: () => void
  onReassign: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints.detail',
  })
  const { t: v } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const who = c.complainant
  return (
    <aside className="space-y-4">
      <Card
        title={k('complainant')}
        side={
          who.anonymous && (
            <Chip tone="violet" icon={Lock}>
              {k('anonymous')}
            </Chip>
          )
        }
      >
        <div className="space-y-3 text-sm">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted font-semibold">
              {who.hidden ? '?' : initialOf(who.name)}
            </span>
            <span className="min-w-0">
              <b className="block">
                {who.hidden ? k('hiddenName') : (who.name ?? k('noName'))}
              </b>
              <small className="text-muted-foreground">
                {who.hidden
                  ? k('hiddenNote')
                  : who.anonymous
                    ? k('anonNote')
                    : k('whoNote')}
              </small>
            </span>
          </div>
          {!who.hidden && (
            <>
              <p className="m-0 flex items-center gap-2 tabular-nums">
                <Phone aria-hidden className="size-4 text-muted-foreground" />
                {who.phone ?? '—'}
              </p>
              <p className="m-0 flex items-center gap-2">
                <Mail aria-hidden className="size-4 text-muted-foreground" />
                {who.email ?? '—'}
              </p>
              <Button size="sm" variant="outline" onClick={onWho}>
                {k('whoDetail')}
              </Button>
            </>
          )}
        </div>
      </Card>
      <Card title={k('business')}>
        <div className="space-y-2 text-sm">
          {c.business ? (
            <p className="m-0">
              <Link
                to="/projects/$projectId"
                params={{ projectId: c.business.project_id }}
                className="font-medium text-primary"
              >
                {c.business.name}
              </Link>
              <small className="block text-muted-foreground">
                {c.business.company}
                {c.business.province && ` · ${c.business.province}`}
              </small>
            </p>
          ) : (
            <p className="m-0 text-muted-foreground">{k('notLinked')}</p>
          )}
          {canLink && (
            <Button size="sm" variant="outline" onClick={onLink}>
              <Link2 className="mr-2 size-4" />
              {k('relink')}
            </Button>
          )}
        </div>
      </Card>
      <Card title={k('officer')}>
        <div className="space-y-2 text-sm">
          <b className="block">
            {c.officer?.name ?? (
              <span className="text-(--tone-warn)">{v('unassigned')}</span>
            )}
          </b>
          {canReassign && (
            <Button size="sm" variant="outline" onClick={onReassign}>
              {k('reassign')}
            </Button>
          )}
        </div>
      </Card>
    </aside>
  )
}
