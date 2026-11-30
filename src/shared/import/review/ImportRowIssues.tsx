export interface ImportRowIssuesProps<T> {
  issues: T[]
  resolve: (item: T) => string
  /**
   * Where the problem is ("Large › Vientiane"), when the module has somewhere to name. What lands
   * in this banner is precisely what the card shows as a read-only chip or does not render at all —
   * "1,000 is not a number" over a product stocked at nine branches names nothing.
   */
  locate?: (item: T) => string | null
  keyOf?: (item: T, index: number) => string
}

/**
 * The problems that have no input of their own, plus every problem while the row is COLLAPSED —
 * that second case is the point of the collapsed view, not a fallback.
 *
 * Generic over the issue type so the same list serves modules whose issues are shaped differently.
 */
export function ImportRowIssues<T>({
  issues,
  resolve,
  locate,
  keyOf,
}: ImportRowIssuesProps<T>) {
  if (issues.length === 0) return null

  return (
    <ul className="space-y-1 rounded-b-lg border border-destructive/40 border-t-0 bg-destructive/5 px-3 py-2 text-destructive text-xs">
      {issues.map((item, index) => {
        const where = locate?.(item) ?? null
        return (
          <li key={keyOf ? keyOf(item, index) : index}>
            {where ? <span className="font-medium">{where} — </span> : null}
            {resolve(item)}
          </li>
        )
      })}
    </ul>
  )
}
