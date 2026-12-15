import { Link } from '@tanstack/react-router'
import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { formatDate } from '@/core/utils/date'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { workPath } from '../model/detail.rules'
import type { ObligationDetail } from '../model/types'

/** Redesign aside (320px): the work path stage by stage, then related records. */
export function WorkPathAside({
  o,
  current,
}: {
  o: ObligationDetail
  current: number
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.detail',
  })
  const path = workPath(o.history, current)

  return (
    <aside className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{k('path')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="m-0 list-none p-0">
            {path.map((s) => (
              <li
                key={s.stage}
                aria-current={s.state === 'now' ? 'step' : undefined}
                className="relative flex gap-3 pb-4 last:pb-0"
              >
                <span
                  aria-hidden
                  className={cn(
                    'z-10 grid size-6 shrink-0 place-items-center rounded-full border font-semibold text-xs',
                    s.state === 'done' &&
                      'border-primary bg-primary text-white',
                    s.state === 'now' &&
                      'border-primary bg-(--brand-soft) text-(--brand-deep)',
                    s.state === 'todo' && 'bg-card text-muted-foreground'
                  )}
                >
                  {s.state === 'done' ? (
                    <Check className="size-3.5" />
                  ) : (
                    s.stage + 1
                  )}
                </span>
                {s.stage < path.length - 1 && (
                  <span
                    aria-hidden
                    className="absolute top-6 bottom-0 left-3 w-px bg-border"
                  />
                )}
                <div className="min-w-0 text-sm">
                  <div
                    className={cn(
                      'flex flex-wrap items-center gap-1.5',
                      s.state === 'todo' && 'text-muted-foreground',
                      s.state === 'now' && 'font-semibold'
                    )}
                  >
                    {t(`modules.obligations.stage.${s.stage}`)}
                    {s.state === 'now' && (
                      <span className="rounded-full bg-(--brand-soft) px-2 text-(--brand-deep) text-xs">
                        {k('here')}
                      </span>
                    )}
                  </div>
                  {s.entry && s.state !== 'todo' && (
                    <small className="block text-muted-foreground">
                      {s.entry.actor?.name ?? k('system')} ·{' '}
                      {formatDate(s.entry.created_at)}
                    </small>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{k('related')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          <Link
            to="/projects/$projectId"
            params={{ projectId: o.project.id }}
            className="block font-medium text-primary"
          >
            {o.project.code} · {o.project.name}
          </Link>
          <small className="block text-muted-foreground">
            {o.company.name}
          </small>
          {o.contact && (
            <small className="block text-muted-foreground">
              {k('contact', {
                name: o.contact.name,
                phone: o.contact.phone ?? '—',
              })}
            </small>
          )}
        </CardContent>
      </Card>
    </aside>
  )
}
