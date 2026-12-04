
export function toQuery<T extends object = Record<string, unknown>>(
  params: T | undefined,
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
