import * as React from 'react'

import type { ExternalFieldErrorLookup } from '@/shared/components/form/core/useFieldError'

export interface RowIssuePlacement<T> {
  /** Absolute RHF path → the issues to render under that control. */
  byField: Map<string, T[]>
  /** Absolute RHF path the server's rejection was placed at, or `null` if it kept its banner. */
  serverInline: string | null
}

/**
 * One grid-wide lookup, published to every `Form*` control through `ExternalFieldErrorProvider`.
 *
 * Deliberately NOT `setError`: a review grid runs without a resolver so that `handleSubmit` always
 * fires and the good rows import while the broken ones stay on screen. Writing to
 * `formState.errors` would reinstate the all-or-nothing gate the grid exists to remove.
 *
 * Local issues win over the server's sentence for the same field — the two overlap, and the local
 * one is already in the operator's language.
 */
export function useIssueLookup<T>(
  placements: RowIssuePlacement<T>[],
  resolveItems: (items: T[]) => string,
  serverMessageAt: (rowIndex: number) => string | null
): ExternalFieldErrorLookup {
  const fieldIssues = React.useMemo(() => {
    const all = new Map<string, T[]>()
    for (const placement of placements) {
      for (const [path, items] of placement.byField) all.set(path, items)
    }
    return all
  }, [placements])

  const serverMessages = React.useMemo(() => {
    const all = new Map<string, string>()
    placements.forEach((placement, index) => {
      if (!placement.serverInline) return
      const message = serverMessageAt(index)
      if (message) all.set(placement.serverInline, message)
    })
    return all
  }, [placements, serverMessageAt])

  return React.useCallback<ExternalFieldErrorLookup>(
    (name) => {
      const items = fieldIssues.get(name)
      if (items) return { message: resolveItems(items) }
      const server = serverMessages.get(name)
      return server ? { message: server } : undefined
    },
    [fieldIssues, serverMessages, resolveItems]
  )
}
