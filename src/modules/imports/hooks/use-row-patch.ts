import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { usePatchRow } from '../api/queries'
import type { RowAction } from '../model/types'

/** The row writes of the validate / duplicates steps, with one error toast. */
export function useRowPatch(jobId: string) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  const patch = usePatchRow(jobId)
  const send = (
    rowNo: number,
    body: Parameters<typeof patch.mutate>[0]['patch']
  ) =>
    patch.mutate(
      { rowNo, patch: body },
      { onError: (e) => toast.error(errorText(e, k('actionError'))) }
    )
  return {
    busy: patch.isPending,
    fix: (rowNo: number, field: string, value: string) =>
      send(rowNo, { fixes: { [field]: value } }),
    skip: (rowNo: number, ignored: boolean) => send(rowNo, { ignored }),
    choose: (rowNo: number, action: RowAction) => send(rowNo, { action }),
  }
}
