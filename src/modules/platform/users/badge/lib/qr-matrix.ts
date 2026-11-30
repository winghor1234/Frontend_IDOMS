import QRCode from 'qrcode'

import type { QrEcc } from './qr-style'

/**
 * The QR module grid, as data.
 *
 * `qrcode` ships a renderer, but it only draws plain black squares — no styling, no centre
 * logo, no control over the quiet zone. `QRCode.create()` hands back the underlying matrix, and
 * every styling option is a walk over it. That keeps the dependency count at zero, the same call
 * this repo already made for `shared/barcode/barcode-encoder.ts` and `shared/utils/zip.ts`.
 */

/**
 * Modules of blank margin around the symbol.
 *
 * FOUR, per the spec. A margin of 1 only scans because surrounding padding happens to supply the
 * rest — which stops being true the moment a QR is exported or printed on its own.
 */
export const QUIET_ZONE = 4

/** The 7×7 finder square that sits in three corners. */
const FINDER = 7

export interface QrMatrix {
  /** Modules per side, excluding the quiet zone. */
  size: number
  /** 1 = dark. */
  get(row: number, col: number): number
  /** Whether this cell belongs to one of the three corner finders. */
  isFinder(row: number, col: number): boolean
  /** Top-left origin of each finder, for the eye renderer. */
  finderOrigins(): { row: number; col: number }[]
}

export function buildQrMatrix(text: string, ecc: QrEcc): QrMatrix {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: ecc })
  const size = modules.size

  const origins = [
    { row: 0, col: 0 },
    { row: 0, col: size - FINDER },
    { row: size - FINDER, col: 0 },
  ]

  return {
    size,
    get: (row, col) => modules.get(row, col),
    isFinder: (row, col) =>
      origins.some(
        (o) =>
          row >= o.row &&
          row < o.row + FINDER &&
          col >= o.col &&
          col < o.col + FINDER
      ),
    finderOrigins: () => origins,
  }
}

export { FINDER as FINDER_SIZE }
