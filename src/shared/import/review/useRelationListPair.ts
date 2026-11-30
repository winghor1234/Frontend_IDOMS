import * as React from 'react'
import { useFormContext } from 'react-hook-form'

import type { LabelledOption } from './lookup-options'

/**
 * The LIST form of {@link useRelationPair}: keeps a multi-valued relation's NAME cell and its
 * MACHINE KEY cell in step.
 *
 * The server unions the two cells by id — a branch named in both counts once — which makes a
 * stale key ADDITIVE rather than a silent redirect, and that is the whole hazard. Remove
 * "Downtown" from `branches` while its code is still sitting in `branches_barcodes` and the row
 * keeps Downtown, reporting success. An export writes BOTH halves, so every re-import starts from
 * exactly that position.
 *
 * So the names control owns the pair: picking names rewrites the key list from the records picked.
 * A name the workbook itself declares has no key yet and simply contributes none.
 *
 * One-way on purpose, unlike the singular hook. Keys→names cannot be inferred for a list without
 * deciding what to do with a code that matches no option, and the multi-select beside it already
 * shows the operator exactly which records the codes name.
 */
export interface RelationListPair {
  /** Pass to the names control's `onValueChange`: rewrites `keysField` from what was picked. */
  onNamesPicked: (values: string[]) => void
  /** The key options, for a second multi-select so the codes stay visible and editable. */
  keyOptions: LabelledOption[]
}

export function useRelationListPair(opts: {
  /** RHF path of the NAMES cell, e.g. `rows.3.branches`. */
  namesField: string
  /** RHF path of the KEYS cell, e.g. `rows.3.branches_barcodes`. */
  keysField: string
  options: readonly LabelledOption[]
}): RelationListPair {
  const { namesField: _namesField, keysField, options } = opts
  const { setValue } = useFormContext()

  const onNamesPicked = React.useCallback(
    (values: string[]) => {
      const keys = values
        .map((value) => options.find((option) => option.value === value)?.key)
        .filter((key): key is string => Boolean(key))
      setValue(keysField, keys, { shouldDirty: true, shouldTouch: true })
    },
    [options, keysField, setValue]
  )

  const keyOptions = React.useMemo(
    () =>
      options
        .filter((option) => Boolean(option.key))
        // Labelled code-first: this control's values ARE the codes, and a list of bare names
        // beside a list of bare names is two controls the operator cannot tell apart.
        .map((option) => ({
          value: option.key as string,
          label: `${option.key} · ${option.label}`,
        })),
    [options]
  )

  return { onNamesPicked, keyOptions }
}
