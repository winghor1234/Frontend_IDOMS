import { useState } from 'react'

import { buildStaticUrl } from '@/core/api/build-api-url'
import { cn } from '@/core/utils/cn'

interface Props {
  /** Root-relative backend path, e.g. `/static/flags/la.svg`. From the server, never built here. */
  src: string
  /** ISO 3166-1 alpha-2, shown as text if the image cannot load. */
  code: string
  className?: string
}

/**
 * A country flag, served from the API host.
 *
 * WHY AN IMAGE AND NOT AN EMOJI. `🇱🇦` is two regional-indicator codepoints, and whether it
 * renders as a flag or as the letters `LA` is entirely up to the font. Windows ships no country
 * flag glyphs at all — and Windows machines are a large share of this product's install base — so the emoji
 * route would silently degrade to two-letter boxes exactly where it matters most.
 *
 * WHY NOT DECORATIVE-ONLY. The flag never carries meaning on its own; the language or country
 * name is always beside it. So it is `alt=""` and `aria-hidden`, and a screen reader reads the
 * name rather than "flag of Laos, Laos".
 *
 * THE 4x3 SVGs CARRY NO WIDTH. They scale to their box, so the caller sets ONE dimension and
 * `object-contain` keeps the rest honest — Nepal's flag is not a rectangle, and forcing an
 * aspect ratio on it stretches it.
 */
export function Flag({ src, code, className }: Props) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    // A missing file should read as a missing flag, not as a broken layout — the two-letter
    // code occupies the same box and still identifies the country.
    return (
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex shrink-0 items-center justify-center rounded-[2px] border bg-muted text-[8px] font-medium uppercase text-muted-foreground',
          className
        )}
      >
        {code}
      </span>
    )
  }

  return (
    <img
      src={buildStaticUrl(src)}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn(
        'shrink-0 rounded-[2px] object-contain ring-1 ring-black/5 dark:ring-white/10',
        className
      )}
    />
  )
}
