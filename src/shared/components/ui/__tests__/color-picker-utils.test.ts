import { describe, expect, it } from 'vitest'

import {
  hexToHsv,
  hsvToHex,
  normalizeHex,
  positionToSv,
  prefersDarkForeground,
  svToPosition,
} from '../color-picker-utils'

describe('normalizeHex', () => {
  it('expands 3-digit shorthand', () => {
    expect(normalizeHex('#abc')).toBe('#aabbcc')
    expect(normalizeHex('#FFF')).toBe('#ffffff')
  })

  it('tolerates a missing hash, surrounding whitespace and any casing', () => {
    expect(normalizeHex('aabbcc')).toBe('#aabbcc')
    expect(normalizeHex('ABCDEF')).toBe('#abcdef')
    expect(normalizeHex('  #FFF ')).toBe('#ffffff')
  })

  it('returns null for anything that is not a colour we store', () => {
    expect(normalizeHex('')).toBeNull()
    expect(normalizeHex(null)).toBeNull()
    expect(normalizeHex(undefined)).toBeNull()
    expect(normalizeHex('red')).toBeNull()
    expect(normalizeHex('#ab')).toBeNull()
    expect(normalizeHex('#ggg')).toBeNull()
  })

  /**
   * Rejected, not truncated. This app stores six digits everywhere; quietly dropping a pasted
   * alpha channel would look like the picker had mangled the value the user pasted.
   */
  it('rejects 8-digit alpha hex rather than dropping the alpha channel', () => {
    expect(normalizeHex('#6366f1ff')).toBeNull()
  })
})

describe('hex <-> hsv round trip', () => {
  // The greys and pure primaries are exactly the cases a `||`-based fallback swallows, because
  // a legitimate hue/saturation/value of 0 is falsy.
  it.each([
    '#000000',
    '#ffffff',
    '#808080',
    '#ff0000',
    '#00ff00',
    '#0000ff',
    '#6366f1',
    '#123456',
    '#fecaca',
  ])('round-trips %s unchanged', (hex) => {
    const hsv = hexToHsv(hex)
    expect(hsv).not.toBeNull()
    expect(hsvToHex(hsv as NonNullable<typeof hsv>)).toBe(hex)
  })

  it('reports value 0 for black and saturation 0 for white', () => {
    expect(hexToHsv('#000000')?.v).toBe(0)
    expect(hexToHsv('#ffffff')?.s).toBe(0)
  })

  it('reads hue from the dominant channel', () => {
    expect(hexToHsv('#ff0000')?.h).toBe(0)
    expect(hexToHsv('#00ff00')?.h).toBe(120)
    expect(hexToHsv('#0000ff')?.h).toBe(240)
  })

  it('returns null rather than throwing on junk input', () => {
    expect(hexToHsv('nonsense')).toBeNull()
    expect(hexToHsv('')).toBeNull()
  })

  it('clamps out-of-range hsv instead of rejecting it', () => {
    expect(hsvToHex({ h: 400, s: 1.4, v: -0.2 })).toBe('#000000')
    expect(hsvToHex({ h: -60, s: 0, v: 1 })).toBe('#ffffff')
  })
})

describe('square projection', () => {
  it('is an identity through position and back', () => {
    for (const s of [0, 0.5, 1]) {
      for (const v of [0, 0.5, 1]) {
        const { x, y } = svToPosition({ s, v })
        expect(positionToSv(x, y)).toEqual({ s, v })
      }
    }
  })

  it('puts full brightness at the top and full saturation at the right', () => {
    expect(svToPosition({ s: 1, v: 1 })).toEqual({ x: 1, y: 0 })
    expect(svToPosition({ s: 0, v: 0 })).toEqual({ x: 0, y: 1 })
  })

  it('clamps a pointer dragged outside the square', () => {
    expect(positionToSv(-0.3, 1.8)).toEqual({ s: 0, v: 0 })
    expect(positionToSv(1.5, -0.4)).toEqual({ s: 1, v: 1 })
  })
})

describe('prefersDarkForeground', () => {
  it('picks a dark tick on the pastel presets and a light one on the saturated ones', () => {
    expect(prefersDarkForeground('#fef08a')).toBe(true)
    expect(prefersDarkForeground('#ffffff')).toBe(true)
    expect(prefersDarkForeground('#6366f1')).toBe(false)
    expect(prefersDarkForeground('#000000')).toBe(false)
  })
})
