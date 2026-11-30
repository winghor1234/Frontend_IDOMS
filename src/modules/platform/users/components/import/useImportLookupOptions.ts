import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { type LabelledOption, labelledUnion } from '@/shared/import/review'

import type { ImportRowValues } from '../../import/rows'

/**
 * Options for the review grid's name-resolved control: the org's real roles plus
 * whatever the sheet invented, with the invented ones marked `· from file`.
 *
 * Without the union an unknown name is simply absent from the list, and the operator is looking at
 * a row rejected for a value they cannot see. Without the LABEL it sits there looking exactly like
 * one of the org's own, which is arguably worse — it reads as confirmation that the name is fine.
 *
 * Keyed on `initialRows`, not the live form values: the list is what the FILE brought in, and
 * re-deriving it on every keystroke would rebuild every row's control.
 */
export function useImportLookupOptions(
  initialRows: ImportRowValues[],
  roleNames: string[]
): { roleOptions: LabelledOption[] } {
  const { t } = useTranslation()
  const fromFile = t('users.import.fromFile')

  const roleOptions = useMemo(
    () =>
      labelledUnion(
        roleNames,
        initialRows.map((row) => row.role),
        fromFile
      ),
    [roleNames, initialRows, fromFile]
  )

  return { roleOptions }
}
