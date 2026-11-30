import { useMemo } from 'react'

import { renderQrSvg } from '../lib/qr-svg'
import { STAFF_BADGE_QR_DESIGN } from '../model/badge-qr-design'

/**
 * The badge's QR, as inline SVG.
 *
 * `payload` is the opaque badge token, never a URL — see `MemberBadge.qr_payload`.
 */
export function BadgeQrImage({ payload }: { payload: string | null }) {
  const svg = useMemo(
    () => (payload ? renderQrSvg(payload, STAFF_BADGE_QR_DESIGN) : null),
    [payload]
  )

  if (!svg) {
    return <div className="size-full rounded-md bg-muted" aria-hidden="true" />
  }

  return (
    <div
      className="size-full"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: generated SVG, sanitised at source (see renderQrSvg).
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}
