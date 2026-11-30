import type { QrCodeStyle } from '../lib/qr-style'

/**
 * The staff badge's QR styling for `renderQrSvg`: plain dark-on-white squares at error-correction
 * level Q, no centre logo. A scanner-first credential should not change shape when anything else
 * in the app does, so this is pinned here rather than derived from a shared default.
 */
export const STAFF_BADGE_QR_DESIGN: QrCodeStyle = {
  code_ecc: 'Q',
  code_module: 'SQUARE',
  code_eye: 'SQUARE',
  code_fg: '#111111',
  code_bg: '#ffffff',
  code_logo: false,
  code_logo_scale_pct: 18,
}
