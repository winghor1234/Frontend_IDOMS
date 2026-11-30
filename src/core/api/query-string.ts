/**
 * The one query-string serializer for this app.
 *
 * `endpoints` holds bare paths — no `?`, no trailing slash — so every client that
 * needs filters composes them here instead of hand-rolling `URLSearchParams`. That
 * hand-rolling is what this replaces: ~40 near-identical blocks, each with its own
 * idea of how a falsy value should behave.
 *
 * Emission rules, chosen to match what those blocks already did:
 *
 * - `undefined`, `null` and `''` are omitted. An empty search box must not send
 *   `search=`, which the backend's `z.string().min(1)` rejects outright.
 * - `false` and `0` ARE emitted. `price_min: 0` is a real floor and `on_sale: false`
 *   is a real filter (the backend's `queryBool` accepts both spellings), so dropping
 *   them silently widened the result set.
 * - Arrays append one entry per item (`category_id=1&category_id=2`) and are omitted
 *   when empty — the backend's `repeatedIds` expects the repeated-key form, not a
 *   comma-joined string.
 * - Keys listed in `flags` emit `'true'` when truthy and are omitted otherwise, never
 *   `'false'`. These are the params where absent and false mean different things:
 *   `archived` is an optional `queryBool`, so `archived=false` filters to rows that are
 *   NOT archived, while omitting it applies no filter at all. Passing such a key
 *   through the default rule turns "show everything" into "show only the negatives".
 *
 * @returns `''` when nothing survives, otherwise a leading-`?` query string, so the
 *          result can always be concatenated straight onto a path.
 */
export function toQuery<T extends object = Record<string, unknown>>(
  params: T | undefined,
  // `keyof T` rather than `string`: a flag key that isn't on the params type is almost
  // always a rename that left this list behind, and silently reverting to the default rule
  // would start sending `?flag=false` — the exact filter inversion the option prevents.
  opts: { flags?: readonly (keyof T & string)[] } = {}
): string {
  if (!params) return ''

  const flags = new Set<string>(opts.flags ?? [])
  const sp = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (flags.has(key)) {
      if (value) sp.set(key, 'true')
      continue
    }
    if (Array.isArray(value)) {
      for (const entry of value) {
        if (entry !== undefined && entry !== null && entry !== '') {
          sp.append(key, String(entry))
        }
      }
      continue
    }
    if (value === undefined || value === null || value === '') continue
    sp.set(key, String(value))
  }

  const qs = sp.toString()
  return qs ? `?${qs}` : ''
}
