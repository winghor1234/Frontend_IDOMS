import { CheckCircle2, LogIn, Mail, Pencil, UserPlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { dmy } from '@/modules/common/model/constants'
import type { Member } from '../model/types'

/** Account facts and the dated milestones of the account (no separate activity feed). */
export function OverviewTab({ member: m }: { member: Member }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.users' })
  const facts: [string, string][] = [
    [k('field.name'), m.name ?? '—'],
    [k('field.username'), m.username ? `@${m.username}` : '—'],
    [k('field.email'), m.email ?? '—'],
    [k('field.phone'), m.phone ?? '—'],
    [k('field.unit'), m.unit ? k(`unit.${m.unit}`) : '—'],
    [k('field.branch'), m.branch?.name ?? k('allBranches')],
    [k('field.role'), m.role?.name ?? k('noRole')],
    [k('field.created'), dmy(m.created_at)],
  ]
  const events = [
    m.last_login_at && {
      icon: LogIn,
      text: k('event.login'),
      at: m.last_login_at,
    },
    m.updated_at !== m.created_at && {
      icon: Pencil,
      text: k('event.updated'),
      at: m.updated_at,
    },
    m.accepted_at &&
      m.accepted_at !== m.invited_at && {
        icon: CheckCircle2,
        text: k('event.accepted'),
        at: m.accepted_at,
      },
    !m.accepted_at && {
      icon: Mail,
      text: k('event.invited'),
      at: m.invited_at,
    },
    { icon: UserPlus, text: k('event.created'), at: m.created_at },
  ].filter((e) => !!e)
  return (
    <div className="grid gap-6 p-4 md:grid-cols-2">
      <div>
        <h3 className="m-0 mb-2 font-bold text-sm">{k('accountInfo')}</h3>
        <dl className="m-0 grid grid-cols-[minmax(110px,auto)_1fr] gap-x-4 gap-y-2 text-sm">
          {facts.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="m-0 break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div>
        <h3 className="m-0 mb-2 font-bold text-sm">{k('recent')}</h3>
        <ol className="m-0 list-none space-y-3 p-0">
          {events.map((e) => (
            <li key={e.text} className="flex items-start gap-2.5">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted">
                <e.icon aria-hidden className="size-3.5" />
              </span>
              <span>
                <span className="block font-medium text-sm">{e.text}</span>
                <span className="text-muted-foreground text-xs tabular-nums">
                  {dmy(e.at)}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
