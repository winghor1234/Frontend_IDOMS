import { useTranslation } from 'react-i18next'

import type { AuditEvent } from '../model/types'

const fmt = (iso: string) => {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`
}

/** "ປະຫວັດ": the audit's activity rows, newest first. */
export function AuditLog({ events }: { events: AuditEvent[] }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.log',
  })
  const rows = [...events].reverse()
  if (!rows.length)
    return (
      <p className="m-0 px-4 py-6 text-center text-muted-foreground text-sm">
        {k('empty')}
      </p>
    )
  return (
    <ol className="m-0 list-none space-y-0 p-4">
      {rows.map((e, i) => (
        <li key={e.id} className="relative flex gap-3 pb-4 last:pb-0">
          <span
            className={`mt-1.5 size-2.5 shrink-0 rounded-full ${i === 0 ? 'bg-primary' : 'bg-muted-foreground/40'}`}
          />
          <span>
            <span className="block text-sm">
              {k(e.summary_key?.replace(/^audit\./, '') ?? 'other', {
                ...e.params,
                verdict: e.params.verdict
                  ? k(`verdict.${String(e.params.verdict)}`)
                  : '',
                defaultValue: k('other'),
              })}
            </span>
            <small className="text-muted-foreground">
              {[e.actor, fmt(e.at)].filter(Boolean).join(' · ')}
            </small>
          </span>
        </li>
      ))}
    </ol>
  )
}
