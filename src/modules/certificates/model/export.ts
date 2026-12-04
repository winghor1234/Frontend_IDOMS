import type { TFunction } from 'i18next'
import { dmy, todayIso } from '@/modules/common/model/constants'
import { downloadDataWorkbook } from '@/shared/export/data-workbook'
import { certificatesApi } from '../api/client'
import type { Certificate } from './types'

const PAGE = 200

/** Every certificate (all statuses), page by page — the list API caps a page at 200. */
async function fetchAll(): Promise<Certificate[]> {
  const all: Certificate[] = []
  for (let offset = 0; ; offset += PAGE) {
    const page = await certificatesApi.list({ limit: PAGE, offset })
    all.push(...page.items)
    if (all.length >= page.total || page.items.length === 0) return all
  }
}

/** Download all certificates as an Excel file. `k` is the `modules.certificates` translator. */
export async function exportCertificates(k: TFunction): Promise<void> {
  const rows = (await fetchAll()).map((c) => ({
    code: c.code,
    status: k(`status.${c.status}`),
    company: c.company.name,
    tin: c.company.tin,
    project: `${c.project.code} ${c.project.name}`,
    obligation: c.obligation
      ? `${c.obligation.code} · ${c.obligation.type}`
      : '',
    period: `${dmy(c.period_start)} – ${dmy(c.period_end)}`,
    amount: Number(c.amount),
    receipt: c.receipt_no ?? '',
    prepared_by: c.prepared_by?.name ?? '',
    signed_by: c.signed_by?.name ?? '',
    signed_at: c.signed_at ? dmy(c.signed_at.slice(0, 10)) : '',
    revoked_reason: c.revoked_reason ?? '',
  }))
  const col = (key: keyof (typeof rows)[number], header: string) => ({
    key,
    header,
  })

  await downloadDataWorkbook({
    fileName: `certificates-${todayIso()}.xlsx`,
    sheets: [
      {
        sheetName: k('title'),
        columns: [
          col('code', k('export.code')),
          col('status', k('export.status')),
          col('company', k('doc.payer')),
          col('tin', 'TIN'),
          col('project', k('doc.project')),
          col('obligation', k('doc.obligation')),
          col('period', k('doc.period')),
          col('amount', k('doc.amount')),
          col('receipt', k('doc.receipt')),
          col('prepared_by', k('export.preparedBy')),
          col('signed_by', k('export.signedBy')),
          col('signed_at', k('export.signedAt')),
          col('revoked_reason', k('export.revokedReason')),
        ],
        rows,
      },
    ],
  })
}
