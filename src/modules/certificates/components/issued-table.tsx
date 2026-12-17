import { Link } from '@tanstack/react-router'
import { Printer } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { dmy, kip } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { isRevoked, issuedOn } from '../model/cert.rules'
import type { Certificate } from '../model/types'
import { CertificateStatusChip } from './certificate-status-chip'

const th = 'px-4 py-2 font-medium'
const td = 'px-4 py-3'

/** "ອອກແລ້ວ": issued and revoked certificates, with view / print. */
export function IssuedTable({ items }: { items: Certificate[] }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.certificates',
  })
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[880px] text-sm">
        <thead className="border-b text-left text-muted-foreground text-xs">
          <tr>
            <th className={th}>{k('table.number')}</th>
            <th className={th}>{k('table.payer')}</th>
            <th className={th}>{k('table.obligation')}</th>
            <th className={th}>{k('table.issued')}</th>
            <th className={`${th} text-right`}>{k('table.amount')}</th>
            <th className={th}>{k('table.status')}</th>
            <th className={th}>
              <span className="sr-only">{k('table.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((c) => {
            const params = { certificateId: c.id }
            return (
              <tr key={c.id} className="border-b last:border-b-0">
                <td className={td}>
                  <Link
                    to="/certificates/$certificateId"
                    params={params}
                    className="font-semibold text-primary tabular-nums"
                  >
                    {c.code}
                  </Link>
                </td>
                <td className={td}>
                  <span className="block">{c.company.name}</span>
                  <span className="text-muted-foreground text-xs">
                    TIN {c.company.tin}
                  </span>
                </td>
                <td className={`${td} tabular-nums`}>
                  {c.obligation?.code ?? c.project.code}
                </td>
                <td className={`${td} tabular-nums`}>{dmy(issuedOn(c))}</td>
                <td className={`${td} text-right font-semibold tabular-nums`}>
                  {kip(c.amount)}
                </td>
                <td className={td}>
                  <CertificateStatusChip status={c.status} />
                </td>
                <td className={`${td} whitespace-nowrap text-right`}>
                  <Button asChild size="sm" variant="outline">
                    <Link to="/certificates/$certificateId" params={params}>
                      {k('view')}
                    </Link>
                  </Button>
                  {!isRevoked(c) && (
                    <Button
                      asChild
                      size="sm"
                      variant="ghost"
                      aria-label={k('printNo', { no: c.code })}
                    >
                      <Link
                        to="/certificates/$certificateId"
                        params={params}
                        search={{ print: true }}
                      >
                        <Printer className="size-4" />
                      </Link>
                    </Button>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
