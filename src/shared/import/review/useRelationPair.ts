import * as React from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import type { LabelledOption } from './lookup-options'

/**
 * Keeps one cross-sheet relation's NAME cell and its MACHINE KEY cell in step.
 *
 * Every relation in these workbooks is a pair — `branch` / `branch_barcode`, `role` /
 * `role_code` — and the server's rule is that the key WINS when
 * it is filled in, with a key that matches nothing failing the row rather than quietly falling
 * back to the name. Two independent inputs would leave the operator to keep that pair honest by
 * hand: pick a branch from the dropdown and the stale code beside it still decides where the row
 * lands, which is the exact failure the key columns exist to prevent.
 *
 * So picking a name WRITES the key (and clears it for a name the workbook itself declares, which
 * has no key yet), and typing a key that matches a known record writes its name. A key that
 * matches nothing is left alone: it may name a record this page's lookup never loaded, and the
 * dry run is the authority on that — it rejects the row on this very cell. `unknownKey` says so
 * advisorily, for a hint under the input.
 *
 * The hook rather than one component because grids render the name cell differently — one may use
 * a `FormSelect`, another an infinite combobox — and only the pairing rule is shared.
 */
export interface RelationPair {
  /** Pass to the name control's `onValueChange`: mirrors the picked record's key into `keyField`. */
  onNamePicked: (value: string) => void
  /** The key cell is filled in but names none of the loaded options — render an advisory hint. */
  unknownKey: boolean
}

const fold = (value: string): string => value.trim().toLowerCase()

export function useRelationPair(opts: {
  /** RHF path of the NAME cell, e.g. `rows.3.branch`. */
  nameField: string
  /** RHF path of the KEY cell, e.g. `rows.3.branch_barcode`. */
  keyField: string
  options: readonly LabelledOption[]
}): RelationPair {
  const { nameField, keyField, options } = opts
  const { setValue } = useFormContext()

  const keyValue = (useWatch({ name: keyField }) as string | undefined) ?? ''

  const byKey = React.useMemo(() => {
    const map = new Map<string, LabelledOption>()
    for (const option of options) {
      const key = fold(option.key ?? '')
      if (key && !map.has(key)) map.set(key, option)
    }
    return map
  }, [options])

  /** Picking a name states the record outright, so the key cell follows it — or is cleared. */
  const onNamePicked = React.useCallback(
    (value: string) => {
      const picked = options.find((option) => option.value === value)
      setValue(keyField, picked?.key ?? '', {
        shouldDirty: true,
        shouldTouch: true,
      })
    },
    [options, keyField, setValue]
  )

  // A key the operator typed or scanned names its record. Only a MATCH writes the name — an
  // unknown code is the dry run's to judge, and blanking the name would hide what the sheet said.
  React.useEffect(() => {
    const match = byKey.get(fold(keyValue))
    if (match) setValue(nameField, match.value, { shouldDirty: true })
  }, [keyValue, byKey, nameField, setValue])

  return {
    onNamePicked,
    unknownKey: Boolean(keyValue.trim()) && !byKey.get(fold(keyValue)),
  }
}
