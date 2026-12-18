import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { type NewExport, reportsApi } from '../api/client'
import { useCreateExport } from '../api/queries'
import type { ExportItem } from '../model/types'

/**
 * Makes an export, then: an Excel file downloads at once; a PDF opens the A4 preview, which
 * prints itself (the browser saves it as PDF).
 */
export function useRunExport() {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  const navigate = useNavigate()
  const create = useCreateExport()
  const fail = (e: unknown) => toast.error(errorText(e, k('dialog.failed')))

  const deliver = (x: ExportItem) => {
    if (x.status === 'FAILED') return toast.error(x.error ?? k('dialog.failed'))
    if (x.format === 'XLSX') {
      reportsApi.download(x).catch(fail)
      return toast.success(k('dialog.created', { file: x.file_name }))
    }
    const { summary, chart, ...filters } = x.filters
    void navigate({
      to: '/reports/preview',
      search: {
        ...filters,
        kind: x.kind,
        print: true,
        summary: summary === false ? false : undefined,
        chart: chart === false ? false : undefined,
      },
    })
  }

  return {
    busy: create.isPending,
    run: (body: NewExport, after?: () => void) =>
      create.mutate(body, {
        onSuccess: (x) => {
          after?.()
          deliver(x)
        },
        onError: fail,
      }),
    /** "ດາວໂຫຼດ / ເປີດ" on a ready one from the history. */
    deliver,
  }
}
