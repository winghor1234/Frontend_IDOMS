import QRCode from 'qrcode'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import {
  type Certificate,
  type CertificateStatus,
  verifyUrl,
} from '../model/certificate-types'
import { dmy } from '../model/constants'
import { kip } from '../model/obligation-types'
import { Chip, type Tone } from './status-chip'

const TONE: Record<CertificateStatus, Tone> = {
  DRAFT: 'muted',
  PENDING_SIGN: 'warn',
  ISSUED: 'ok',
  REVOKED: 'bad',
}

export function CertificateStatusChip({
  status,
}: {
  status: CertificateStatus
}) {
  const { t } = useTranslation()
  return (
    <Chip tone={TONE[status]}>
      {t(`modules.certificates.status.${status}`)}
    </Chip>
  )
}

/** QR code of the public verify URL, as an <img>. */
export function VerifyQr({
  token,
  size = 112,
}: {
  token: string
  size?: number
}) {
  const [src, setSrc] = useState<string>()
  useEffect(() => {
    let live = true
    QRCode.toDataURL(verifyUrl(token), { margin: 1, width: size * 2 })
      .then((url) => live && setSrc(url))
      .catch(() => live && setSrc(undefined))
    return () => {
      live = false
    }
  }, [token, size])
  return src ? (
    <img src={src} width={size} height={size} alt="QR" className="block" />
  ) : (
    <div style={{ width: size, height: size }} className="rounded bg-muted" />
  )
}

/**
 * The certificate itself (prototype `.certdoc`): national header, department, title, number,
 * details, the attestation, the two signature blocks and a QR code to the public check page.
 * `.print-area` makes it the only thing printed.
 */
export function CertificateDoc({ c }: { c: Certificate }) {
  const { t } = useTranslation()
  const k = (s: string, o?: Record<string, unknown>) =>
    t(`modules.certificates.doc.${s}`, o)
  const stamp =
    c.status === 'PENDING_SIGN'
      ? k('unsigned')
      : c.status === 'REVOKED'
        ? k('revoked')
        : null

  return (
    <article className="print-area relative mx-auto max-w-[720px] overflow-hidden rounded-2xl border bg-white p-10 text-center text-neutral-900 shadow-(--e2)">
      {stamp && (
        <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-0 grid place-items-center font-bold text-5xl opacity-15',
            c.status === 'REVOKED' ? 'text-red-700' : 'text-amber-600'
          )}
          style={{ transform: 'rotate(-18deg)' }}
        >
          {stamp}
        </div>
      )}
      <div className="text-neutral-500 text-sm leading-relaxed">
        {k('nation1')}
        <br />
        {k('nation2')}
      </div>
      <div className="mt-5 mb-1 font-semibold">{k('department')}</div>
      <h1 className="my-1.5 font-bold text-2xl text-emerald-800">
        {k('title')}
      </h1>
      <p className="m-0 mb-6 text-neutral-500">
        {k('number', {
          code: c.code,
          date: dmy((c.signed_at ?? c.created_at).slice(0, 10)),
        })}
      </p>

      <dl className="mx-auto m-0 grid max-w-[520px] grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-left">
        <dt className="text-neutral-500">{k('payer')}</dt>
        <dd className="m-0 text-right font-bold">{c.company.name}</dd>
        <dt className="text-neutral-500">TIN</dt>
        <dd className="m-0 text-right">{c.company.tin}</dd>
        <dt className="text-neutral-500">{k('project')}</dt>
        <dd className="m-0 text-right">
          {c.project.code} {c.project.name}
        </dd>
        <dt className="text-neutral-500">{k('obligation')}</dt>
        <dd className="m-0 text-right">
          {c.obligation ? `${c.obligation.code} · ${c.obligation.type}` : '—'}
        </dd>
        <dt className="text-neutral-500">{k('period')}</dt>
        <dd className="m-0 text-right">
          {dmy(c.period_start)} – {dmy(c.period_end)}
        </dd>
        <dt className="text-neutral-500">{k('amount')}</dt>
        <dd className="m-0 text-right font-bold">{kip(c.amount)}</dd>
        <dt className="text-neutral-500">{k('receipt')}</dt>
        <dd className="m-0 text-right">{c.receipt_no ?? '—'}</dd>
      </dl>

      <p className="mx-auto mt-6 max-w-[560px] leading-relaxed">
        {k('attest')}
      </p>

      <div className="mt-10 grid grid-cols-[1fr_auto_1fr] items-end gap-4 text-sm">
        <div>
          {k('officer')}
          <div className="mt-8 border-neutral-400 border-t border-dotted pt-1">
            {c.prepared_by?.name ?? ''}
          </div>
        </div>
        <div className="grid justify-items-center gap-1">
          <VerifyQr token={c.verify_token} />
          <small className="text-neutral-500">{k('scan')}</small>
        </div>
        <div>
          {k('head')}
          <div className="mt-8 border-neutral-400 border-t border-dotted pt-1">
            {c.status === 'ISSUED' ? c.signed_by?.name : ''}
          </div>
        </div>
      </div>
    </article>
  )
}
