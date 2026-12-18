import { useTranslation } from 'react-i18next'

import { dmy } from '@/modules/common/model/constants'
import { pointsOf } from '../model/audit.rules'
import type { AuditDetail } from '../model/types'

/** The printable audit report (A4): facts, every criterion with its result, findings, signatures. */
export function AuditDoc({ a }: { a: AuditDetail }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const open = a.findings.filter((f) => f.status === 'OPEN')
  return (
    <article className="print-area mx-auto hidden max-w-[210mm] space-y-4 bg-white p-8 text-black text-sm print:block">
      <header className="text-center">
        <h1 className="m-0 font-bold text-lg">{k('doc.title')}</h1>
        <p className="m-0">{a.code}</p>
      </header>
      <dl className="m-0 grid grid-cols-[9rem_1fr] gap-x-3 gap-y-1">
        <dt>{k('doc.business')}</dt>
        <dd className="m-0">
          {a.business.name} ({a.business.company})
        </dd>
        <dt>TIN</dt>
        <dd className="m-0">{a.business.tin}</dd>
        <dt>{k('doc.type')}</dt>
        <dd className="m-0">
          {k(`type.${a.type}`)} {a.year}
        </dd>
        <dt>{k('doc.visit')}</dt>
        <dd className="m-0">{dmy(a.visit_date)}</dd>
        <dt>{k('doc.team')}</dt>
        <dd className="m-0">
          {[a.lead?.name, ...a.members.map((m) => m.name)]
            .filter(Boolean)
            .join(', ')}
        </dd>
        <dt>{k('doc.result')}</dt>
        <dd className="m-0 font-bold">
          {a.score === null
            ? k('verdict.WAIT')
            : `${a.score}% · ${k(`verdict.${a.tab}`)}`}
        </dd>
      </dl>
      <table className="w-full border-collapse border-black border-t-2 text-left text-xs">
        <thead>
          <tr className="border-black border-b">
            <th className="py-1.5">{k('doc.criterion')}</th>
            <th className="py-1.5">{k('doc.mark')}</th>
            <th className="py-1.5 text-right">{k('doc.points')}</th>
          </tr>
        </thead>
        <tbody>
          {a.items.map((i) => (
            <tr key={i.id} className="border-neutral-300 border-b align-top">
              <td className="py-1">
                {i.code} · {i.name}
                {i.note && (
                  <span className="block text-neutral-600">{i.note}</span>
                )}
              </td>
              <td className="py-1">{k(`mark.${i.result ?? 'NONE'}`)}</td>
              <td className="py-1 text-right tabular-nums">
                {pointsOf(i) ?? '—'} / {i.weight}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {open.length > 0 && (
        <section>
          <h2 className="m-0 mb-1 font-bold text-sm">{k('doc.findings')}</h2>
          <ol className="m-0 pl-5">
            {open.map((f) => (
              <li key={f.id}>
                {f.title} — {f.action} ({k('doc.by', { date: dmy(f.due_date) })}
                )
              </li>
            ))}
          </ol>
        </section>
      )}
      <div className="grid grid-cols-2 gap-10 pt-8 text-center">
        <div>
          <p className="m-0">{k('doc.signLead')}</p>
          <div className="mt-12 border-black border-t pt-1">
            {a.lead?.name ?? ''}
          </div>
        </div>
        <div>
          <p className="m-0">{k('doc.signHead')}</p>
          <div className="mt-12 border-black border-t pt-1">&nbsp;</div>
        </div>
      </div>
    </article>
  )
}
