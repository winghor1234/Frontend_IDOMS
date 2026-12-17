import { useTranslation } from 'react-i18next'

import { dmy, kip } from '@/modules/common/model/constants'
import { isRevoked, issuedOn, obligationLabel } from '../model/cert.rules'
import type { Certificate } from '../model/types'
import { VerifyQr } from './verify-qr'

/**
 * The certificate itself (design `Cert` `.doc`): national header, department + number, title,
 * the facts, the attestation, two signature blocks and the verify code + QR. A revoked one gets
 * the "ຖອນແລ້ວ" stamp. `.print-area` makes it the only thing printed.
 */
export function CertificateDoc({ c }: { c: Certificate }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.certificates.doc',
  })
  const facts: [string, string][] = [
    [k('payer'), c.company.name],
    ['TIN', c.company.tin],
    [k('obligation'), obligationLabel(c)],
    [k('period'), `${dmy(c.period_start)} – ${dmy(c.period_end)}`],
    [k('amount'), kip(c.amount)],
    [k('receipt'), c.receipt_no ?? '—'],
  ]

  return (
    <article className="print-area mx-auto max-w-[760px] space-y-5 rounded-lg border bg-white p-10 text-neutral-900">
      <div className="text-center">
        <b className="block">{k('nation1')}</b>
        <span className="block">{k('nation2')}</span>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <b>{k('department')}</b>
        <span className="text-sm tabular-nums">
          {k('number', { code: c.code, date: dmy(issuedOn(c)) })}
        </span>
      </div>
      <h2 className="m-0 text-center font-bold text-[22px] text-[var(--brand-deep,#065f46)]">
        {k('title')}
      </h2>
      {isRevoked(c) && (
        <div className="text-center">
          <span className="inline-block -rotate-6 border-[3px] border-red-700 px-6 py-1 font-bold text-2xl text-red-700">
            {k('revoked')}
          </span>
        </div>
      )}
      <dl className="m-0 grid grid-cols-[minmax(120px,auto)_1fr] gap-x-6 gap-y-2">
        {facts.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-neutral-500">{label}</dt>
            <dd className="m-0 font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="m-0 text-center leading-relaxed">{k('attest')}</p>
      <div className="grid grid-cols-2 gap-10 pt-2 text-sm">
        <Signature title={k('officer')} line={k('signName')} />
        <Signature title={k('head')} line={k('signStamp')} />
      </div>
      <div className="flex flex-col items-center gap-1 text-neutral-500 text-sm">
        <VerifyQr token={c.verify_token} />
        <span>
          {k('verifyCode')}{' '}
          <span className="font-mono text-neutral-900">{c.verify_code}</span>
        </span>
      </div>
    </article>
  )
}

function Signature({ title, line }: { title: string; line: string }) {
  return (
    <div>
      {title}
      <div className="mt-14 border-neutral-400 border-t border-dotted pt-1 text-neutral-500 text-xs">
        {line}
      </div>
    </div>
  )
}
