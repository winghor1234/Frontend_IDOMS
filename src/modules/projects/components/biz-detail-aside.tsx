import { Link } from '@tanstack/react-router'
import { Mail, Phone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { dmy, kip } from '@/modules/common/model/constants'
import type { ObligationListItem } from '@/modules/obligations/model/types'
import { daysLeft, upcomingDues } from '../model/biz.rules'
import type { ProjectDetail } from '../model/types'

/** ຜູ້ຕິດຕໍ່ຫຼັກ: initial, name, position, phone and email. */
export function ContactCard({ p }: { p: ProjectDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.detail',
  })
  const c = p.company.primary_contact
  return (
    <section className="rounded-lg border bg-card p-4">
      <h2 className="mt-0 mb-3 font-bold text-sm">{k('contact')}</h2>
      {c ? (
        <div className="flex items-start gap-3 text-sm">
          <span
            aria-hidden
            className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 font-bold text-primary"
          >
            {c.full_name.trim().charAt(0)}
          </span>
          <div className="min-w-0 space-y-0.5">
            <b className="block">{c.full_name}</b>
            {c.position && (
              <span className="block text-muted-foreground">{c.position}</span>
            )}
            {c.phone && (
              <a href={`tel:${c.phone}`} className="flex items-center gap-1.5">
                <Phone aria-hidden className="size-3.5" /> {c.phone}
              </a>
            )}
            {c.email && (
              <a
                href={`mailto:${c.email}`}
                className="flex items-center gap-1.5 break-all"
              >
                <Mail aria-hidden className="size-3.5" /> {c.email}
              </a>
            )}
          </div>
        </div>
      ) : (
        <p className="m-0 text-muted-foreground text-sm">{k('noContact')}</p>
      )}
    </section>
  )
}

/** ກຳນົດທີ່ຈະມາ: the next open obligations with what is left and the days to go. */
export function UpcomingCard({ items }: { items: ObligationListItem[] }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.detail',
  })
  const next = upcomingDues(items)
  return (
    <section className="rounded-lg border bg-card p-4">
      <h2 className="mt-0 mb-3 font-bold text-sm">{k('upcoming')}</h2>
      {next.length === 0 && (
        <p className="m-0 text-muted-foreground text-sm">{k('noUpcoming')}</p>
      )}
      <ul className="m-0 list-none space-y-3 p-0">
        {next.map((o) => {
          const days = daysLeft(o.due_date) ?? 0
          return (
            <li key={o.id} className="text-sm">
              <Link
                to="/obligations/$obligationId"
                params={{ obligationId: o.id }}
                className="font-semibold hover:underline"
              >
                {o.code} · {o.type.name}
              </Link>
              <span className="block text-muted-foreground text-xs">
                {k('due', { date: dmy(o.due_date) })} · {kip(o.balance)}
              </span>
              <span
                className={cn(
                  'text-xs',
                  days < 0 ? 'text-(--tone-bad)' : 'text-(--tone-warn)'
                )}
              >
                {days < 0
                  ? k('late', { count: -days })
                  : k('left', { count: days })}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
