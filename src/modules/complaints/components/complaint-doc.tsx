import { useTranslation } from 'react-i18next'

import { dmy } from '@/modules/common/model/constants'
import type { ComplaintDetail } from '../model/types'

/** The printable complaint record (A4). The contact is left out when the reader may not see it. */
export function ComplaintDoc({ c }: { c: ComplaintDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const who = c.complainant
  const rows: [string, string][] = [
    [k('detail.strip.code'), c.code],
    [k('form.cTitle'), c.title],
    [k('form.cCategory'), k(`category.${c.category}`)],
    [k('form.cPriority'), k(`priority.${c.priority}`)],
    [
      k('detail.strip.received'),
      `${dmy(c.received_date)} · ${k(`channel.${c.channel}`)}`,
    ],
    [k('detail.strip.due'), dmy(c.due_date)],
    [
      k('form.cBusiness'),
      c.business
        ? `${c.business.name} (${c.business.company})`
        : k('unknownBusiness'),
    ],
    [
      k('form.cWho'),
      who.hidden
        ? k('detail.hiddenName')
        : [who.name, who.phone, who.email].filter(Boolean).join(' · '),
    ],
    [k('detail.place'), c.place ?? '—'],
    [k('detail.strip.officer'), c.officer?.name ?? k('unassigned')],
    [k('col.status'), k(`status.${c.status}`)],
  ]
  return (
    <article className="print-area mx-auto hidden max-w-[210mm] space-y-4 bg-white p-8 text-black text-sm print:block">
      <header className="text-center">
        <p className="m-0">{k('print.org')}</p>
        <h1 className="m-0 font-bold text-lg">{k('print.title')}</h1>
      </header>
      <dl className="m-0 grid grid-cols-[10rem_1fr] gap-x-3 gap-y-1">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt>{label}</dt>
            <dd className="m-0">{value}</dd>
          </div>
        ))}
      </dl>
      <section>
        <h2 className="m-0 font-bold text-base">{k('detail.content')}</h2>
        <p className="m-0 whitespace-pre-line">{c.description}</p>
        {c.request && (
          <p className="m-0 mt-1">
            {k('detail.request')}: {c.request}
          </p>
        )}
      </section>
      {c.entries.length > 0 && (
        <section>
          <h2 className="m-0 font-bold text-base">{k('detail.tab.inv')}</h2>
          <ul className="m-0 pl-5">
            {c.entries.map((e) => (
              <li key={e.id}>
                {dmy(e.date)} · {k(`activity.${e.activity}`)} — {e.note}
              </li>
            ))}
          </ul>
        </section>
      )}
      {c.resolution && (
        <section>
          <h2 className="m-0 font-bold text-base">{k('detail.tab.res')}</h2>
          <p className="m-0">
            {k(`outcome.${c.resolution.outcome}`)}: {c.resolution.summary}
          </p>
          {c.resolution.actions && (
            <p className="m-0">
              {k('detail.resActions')}: {c.resolution.actions}
              {c.resolution.action_due && ` (${dmy(c.resolution.action_due)})`}
            </p>
          )}
        </section>
      )}
    </article>
  )
}
