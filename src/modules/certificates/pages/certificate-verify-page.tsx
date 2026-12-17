import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { CheckCircle2, Loader2, XCircle } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { dmy, kip } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { certificatesApi } from '../api/client'
import type { PublicCertificate } from '../model/types'

/**
 * PUBLIC page (no login): the QR code opens it with `?token=`, or a visitor types the printed
 * code (`?code=OTS-…`). Says whether the certificate is genuine and still valid.
 */
export function CertificateVerifyPage({ keyValue }: { keyValue?: string }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.certificates.verify',
  })
  const q = useQuery({
    queryKey: ['public-certificate', keyValue],
    queryFn: () => certificatesApi.verifyPublic(keyValue as string),
    enabled: !!keyValue,
    retry: false,
  })

  return (
    <div className="grid min-h-svh place-items-center bg-muted/40 p-4">
      <div className="w-full max-w-md space-y-5 rounded-lg border bg-card p-6">
        <p className="m-0 text-center text-muted-foreground text-sm">
          {k('heading')}
        </p>
        {q.isLoading ? (
          <Loader2 className="mx-auto my-8 h-8 w-8 animate-spin text-muted-foreground" />
        ) : q.data ? (
          <Result c={q.data} />
        ) : (
          keyValue && (
            <div className="text-center">
              <XCircle className="mx-auto h-12 w-12 text-red-600" />
              <h1 className="mt-2 font-bold text-xl">{k('notFound')}</h1>
              <p className="m-0 text-muted-foreground text-sm">
                {k('notFoundHint')}
              </p>
            </div>
          )
        )}
        <CodeForm />
      </div>
    </div>
  )
}

function Result({ c }: { c: PublicCertificate }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.certificates.verify',
  })
  const valid = c.status === 'ISSUED'
  const rows: [string, string][] = [
    [k('payer'), c.company],
    ['TIN', c.tin],
    [k('obligation'), c.obligation ?? c.project],
    [k('period'), `${dmy(c.period_start)} – ${dmy(c.period_end)}`],
    [k('amount'), kip(c.amount)],
    ...(c.issued_at
      ? [[k('issuedAt'), dmy(c.issued_at.slice(0, 10))] as [string, string]]
      : []),
  ]
  return (
    <>
      <div className="text-center">
        {valid ? (
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        ) : (
          <XCircle className="mx-auto h-12 w-12 text-red-600" />
        )}
        <h1 className="mt-2 font-bold text-xl">
          {valid ? k('valid') : k('revoked')}
        </h1>
        <p className="m-0 text-muted-foreground tabular-nums">
          {c.code} · {c.verify_code}
        </p>
      </div>
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="m-0 text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

/** Type the "ລະຫັດກວດສອບ" printed on the paper. */
function CodeForm() {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.certificates.verify',
  })
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  return (
    <form
      className="flex gap-2 border-t pt-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (code.trim())
          navigate({
            to: '/verify-certificate',
            search: { code: code.trim().toUpperCase() },
          })
      }}
    >
      <Input
        aria-label={k('codeLabel')}
        placeholder="OTS-XXXX-XXXX"
        value={code}
        onChange={(e) => setCode(e.target.value)}
      />
      <Button type="submit" variant="outline">
        {k('check')}
      </Button>
    </form>
  )
}
