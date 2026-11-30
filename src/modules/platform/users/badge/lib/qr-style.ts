/**
 * How a QR code is drawn: the `code_*` styling `renderQrSvg` reads.
 *
 * Trimmed from the table-card design this renderer was written for — the header/CTA/Wi-Fi/paper
 * fields belonged to a printable card the staff badge never had, so only the fields the renderer
 * actually reads are kept. The names stay flat and `code_`-prefixed on purpose: they are the same
 * keys the renderer, its tests and any future stored design already use.
 */

/** Error-correction level. Q leaves room for a centre logo without hurting scans. */
export type QrEcc = 'L' | 'M' | 'Q' | 'H'

export type QrModuleStyle = 'SQUARE' | 'DOT' | 'ROUNDED'

export type QrEyeStyle = 'SQUARE' | 'ROUNDED' | 'CIRCLE'

export interface QrCodeStyle {
  code_ecc: QrEcc
  code_module: QrModuleStyle
  code_eye: QrEyeStyle
  /** `#rrggbb`. The modules themselves. */
  code_fg: string
  /** `#rrggbb`. The symbol's background, and the knock-out plate behind a centre logo. */
  code_bg: string
  /** Emblem in the CENTRE of the QR. Off for the badge. */
  code_logo: boolean
  /** % of the symbol's width. */
  code_logo_scale_pct: number
}
