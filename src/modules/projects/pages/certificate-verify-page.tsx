import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, Loader2, XCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { buildApiUrl } from '@/core/api/build-api-url'
import { endpoints } from '@/core/api/endpoints'
import type { PublicCertificate } from '../model/certificate-types'
import { dmy } from '../model/constants'
import { kip } from '../model/obligation-types'

async function fetchPublic(token: string): Promise<PublicCertificate | null> {
  const r = await fetch(buildApiUrl(endpoints.certificates.verify(token)))
  if (r.status === 404 || r.status === 422) return null
  if (!r.ok) throw new Error(String(r.status))
  return r.json()
}

/**
 * PUBLIC page the QR code on a printed certificate opens (no login): says whether the
 * certificate is genuine and still valid, with the few facts printed on it.
 */
export function CertificateVerifyPage({ token }: { token?: string }) {
  const { t } = useTranslation()
  const k = (s: string, o?: Record<string, unknown>) =>
    t(`modules.certificates.verify.${s}`, o)
  const q = useQuery({
    queryKey: ['public-certificate', token],
    queryFn: () => fetchPublic(token as string),
    enabled: !!token,
    retry: false,
  })
  const c = q.data
  const valid = c?.status === 'ISSUED'

  return (
    <div className="grid min-h-svh place-items-center bg-muted/40 p-4">
      <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-(--e2)">
        <p className="m-0 text-center text-muted-foreground text-sm">
          {k('heading')}
        </p>
        {q.isLoading ? (
          <Loader2 className="mx-auto my-8 h-8 w-8 animate-spin text-muted-foreground" />
        ) : !c ? (
          <div className="my-6 text-center">
            <XCircle className="mx-auto h-12 w-12 text-red-600" />
            <h1 className="mt-2 font-bold text-xl">{k('notFound')}</h1>
            <p className="m-0 text-muted-foreground text-sm">
              {k('notFoundHint')}
            </p>
          </div>
        ) : (
          <>
            <div className="my-5 text-center">
              {valid ? (
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              ) : (
                <XCircle className="mx-auto h-12 w-12 text-red-600" />
              )}
              <h1 className="mt-2 font-bold text-xl">
                {valid ? k('valid') : k('revoked')}
              </h1>
              <p className="m-0 text-muted-foreground">{c.code}</p>
            </div>
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              <dt className="text-muted-foreground">{k('payer')}</dt>
              <dd className="m-0 text-right font-bold">{c.company}</dd>
              <dt className="text-muted-foreground">TIN</dt>
              <dd className="m-0 text-right">{c.tin}</dd>
              <dt className="text-muted-foreground">{k('obligation')}</dt>
              <dd className="m-0 text-right">{c.obligation ?? c.project}</dd>
              <dt className="text-muted-foreground">{k('period')}</dt>
              <dd className="m-0 text-right">
                {dmy(c.period_start)} – {dmy(c.period_end)}
              </dd>
              <dt className="text-muted-foreground">{k('amount')}</dt>
              <dd className="m-0 text-right font-bold">{kip(c.amount)}</dd>
              {c.signed_at && (
                <>
                  <dt className="text-muted-foreground">{k('signedAt')}</dt>
                  <dd className="m-0 text-right">
                    {dmy(c.signed_at.slice(0, 10))}
                  </dd>
                </>
              )}
            </dl>
          </>
        )}
      </div>
    </div>
  )
}
