import QRCode from 'qrcode'
import { describe, expect, it } from 'vitest'

import { buildQrMatrix, QUIET_ZONE } from '../qr-matrix'
import type { QrCodeStyle } from '../qr-style'
import { renderQrSvg } from '../qr-svg'

const URL_UNDER_TEST =
  'http://localhost:3103/badge?token=8f14e45fceea167a5a36dedd4bea2543'

const DEFAULT_DESIGN: QrCodeStyle = {
  code_ecc: 'Q',
  code_module: 'SQUARE',
  code_eye: 'SQUARE',
  code_fg: '#111111',
  code_bg: '#ffffff',
  code_logo: false,
  code_logo_scale_pct: 18,
}

const design = (patch: Partial<QrCodeStyle> = {}): QrCodeStyle => ({
  ...DEFAULT_DESIGN,
  ...patch,
})

/** Dark modules that are NOT part of a corner finder — what the module path must contain. */
function expectedModuleCount(ecc: QrCodeStyle['code_ecc']) {
  const m = buildQrMatrix(URL_UNDER_TEST, ecc)
  let n = 0
  for (let row = 0; row < m.size; row++) {
    for (let col = 0; col < m.size; col++) {
      if (m.get(row, col) && !m.isFinder(row, col)) n++
    }
  }
  return n
}

function parse(svg: string): SVGElement {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
  expect(doc.querySelector('parsererror')).toBeNull()
  return doc.documentElement as unknown as SVGElement
}

/** Every subpath starts with `M`, so counting them counts the shapes drawn. */
const shapeCount = (d: string) => (d.match(/M/g) ?? []).length

/**
 * The axis-aligned boxes in a path, in paint order. Both `squarePath` and a square-cornered
 * `boxPath` emit `M{x} {y}h{w}v{h}h{-w}Z`, which is all the grid replay below needs; the rounded
 * and dot styles are paint, and the module walk that produces them is covered separately.
 */
function boxes(d: string): { x: number; y: number; w: number; h: number }[] {
  const out: { x: number; y: number; w: number; h: number }[] = []
  const re = /M(-?[\d.]+) (-?[\d.]+)h(-?[\d.]+)v(-?[\d.]+)h(-?[\d.]+)Z/g
  let hit = re.exec(d)
  while (hit) {
    out.push({
      x: Number(hit[1]),
      y: Number(hit[2]),
      w: Number(hit[3]),
      h: Number(hit[4]),
    })
    hit = re.exec(d)
  }
  return out
}

describe('renderQrSvg', () => {
  it('emits well-formed SVG', () => {
    expect(parse(renderQrSvg(URL_UNDER_TEST, design())).tagName).toBe('svg')
  })

  it('draws exactly the dark modules the encoder produced, no more and no fewer', () => {
    // The single property that decides whether the thing scans. A styling change that dropped or
    // invented one module would still LOOK like a QR code and read as nothing.
    const svg = parse(renderQrSvg(URL_UNDER_TEST, design()))
    const modulePath = svg.querySelectorAll('path')[0].getAttribute('d') ?? ''
    expect(shapeCount(modulePath)).toBe(expectedModuleCount('Q'))
  })

  it('preserves the module count across every style, since style is paint and not data', () => {
    const expected = expectedModuleCount('Q')
    for (const code_module of ['SQUARE', 'DOT', 'ROUNDED'] as const) {
      const svg = parse(renderQrSvg(URL_UNDER_TEST, design({ code_module })))
      const d = svg.querySelectorAll('path')[0].getAttribute('d') ?? ''
      expect(shapeCount(d), code_module).toBe(expected)
    }
  })

  it('tracks the encoder when the ECC level changes the symbol version', () => {
    const l = parse(renderQrSvg(URL_UNDER_TEST, design({ code_ecc: 'L' })))
    const h = parse(renderQrSvg(URL_UNDER_TEST, design({ code_ecc: 'H' })))
    const dOf = (s: SVGElement) =>
      s.querySelectorAll('path')[0].getAttribute('d') ?? ''
    expect(shapeCount(dOf(l))).toBe(expectedModuleCount('L'))
    expect(shapeCount(dOf(h))).toBe(expectedModuleCount('H'))
    // H needs more room for its check words, so it encodes into a larger grid.
    expect(h.getAttribute('viewBox')).not.toBe(l.getAttribute('viewBox'))
  })

  it('surrounds the symbol with the spec-mandated 4-module quiet zone', () => {
    // A margin of 1 only scans because surrounding padding makes up the difference — which stops
    // being true for a bare export.
    const m = buildQrMatrix(URL_UNDER_TEST, 'Q')
    const span = m.size + QUIET_ZONE * 2
    const svg = parse(renderQrSvg(URL_UNDER_TEST, design()))
    expect(svg.getAttribute('viewBox')).toBe(`0 0 ${span} ${span}`)
  })

  it('draws all three finders as eyes, outside the module path', () => {
    const svg = parse(renderQrSvg(URL_UNDER_TEST, design()))
    const paths = svg.querySelectorAll('path')
    // One shape per finder in each of the three eye layers: outer box, gap, centre.
    expect(shapeCount(paths[1].getAttribute('d') ?? '')).toBe(3)
    expect(shapeCount(paths[2].getAttribute('d') ?? '')).toBe(3)
    expect(shapeCount(paths[3].getAttribute('d') ?? '')).toBe(3)
  })

  it('paints a grid identical to the encoder matrix, quiet zone included', () => {
    // Counting shapes is not enough: the eyes are three overlapping layers, and painting them in
    // the wrong order hides the centre of every finder under its own gap. That renders as a
    // plausible-looking QR with hollow eyes that no scanner can locate, and every shape count
    // above still passes. So replay the paint operations and compare the RESULT, cell by cell.
    const m = buildQrMatrix(URL_UNDER_TEST, 'Q')
    const span = m.size + QUIET_ZONE * 2
    const svg = parse(renderQrSvg(URL_UNDER_TEST, design()))
    const fg = svg.querySelectorAll('path')[0].getAttribute('fill')

    const grid: number[][] = Array.from({ length: span }, () =>
      new Array<number>(span).fill(0)
    )
    for (const path of Array.from(svg.querySelectorAll('path'))) {
      const dark = path.getAttribute('fill') === fg ? 1 : 0
      for (const box of boxes(path.getAttribute('d') ?? '')) {
        for (let row = box.y; row < box.y + box.h; row++) {
          for (let col = box.x; col < box.x + box.w; col++)
            grid[row][col] = dark
        }
      }
    }

    const wrong: string[] = []
    for (let row = 0; row < span; row++) {
      for (let col = 0; col < span; col++) {
        const inSymbol =
          row >= QUIET_ZONE &&
          row < QUIET_ZONE + m.size &&
          col >= QUIET_ZONE &&
          col < QUIET_ZONE + m.size
        const want = inSymbol
          ? m.get(row - QUIET_ZONE, col - QUIET_ZONE)
            ? 1
            : 0
          : 0
        if (grid[row][col] !== want) wrong.push(`${row},${col}`)
      }
    }
    expect(wrong).toEqual([])
  })

  it('applies the chosen colours', () => {
    const svg = parse(
      renderQrSvg(
        URL_UNDER_TEST,
        design({ code_fg: '#c23a00', code_bg: '#fffdf7' })
      )
    )
    expect(svg.querySelector('rect')?.getAttribute('fill')).toBe('#fffdf7')
    expect(svg.querySelectorAll('path')[0].getAttribute('fill')).toBe('#c23a00')
  })

  it('omits the logo unless it is BOTH enabled and already a data URI', () => {
    // A remote href survives this render and then silently disappears once the SVG is rasterised —
    // an `Image`-loaded SVG fetches nothing. Refusing it here is what makes that failure
    // impossible rather than merely unlikely.
    expect(
      renderQrSvg(URL_UNDER_TEST, design({ code_logo: true }))
    ).not.toContain('<image')
    expect(
      renderQrSvg(URL_UNDER_TEST, design({ code_logo: false }), {
        logoDataUrl: 'data:image/png;base64,AAA',
      })
    ).not.toContain('<image')
    expect(
      renderQrSvg(URL_UNDER_TEST, design({ code_logo: true }), {
        logoDataUrl: 'data:image/png;base64,AAA',
      })
    ).toContain('<image')
  })

  it('refuses a colour that is not a plain hex, since it lands in markup verbatim', () => {
    // The caller renders this string with `dangerouslySetInnerHTML`, so the renderer sanitises
    // rather than trusting the model to have done it.
    const svg = renderQrSvg(
      URL_UNDER_TEST,
      design({
        code_fg: '#000" onload="alert(1)' as string,
        code_bg: 'url(#x)',
      })
    )
    expect(svg).not.toContain('onload')
    expect(svg).not.toContain('url(#x)')
    expect(svg).toContain('#111111')
    expect(svg).toContain('#ffffff')
    expect(parse(svg).tagName).toBe('svg')
  })

  it('refuses a logo href that is not an inline image', () => {
    // Two failure modes in one guard: a script URL, and — far likelier — a remote URL that would
    // render blank once rasterised. Dropping it makes the loss visible on screen instead of at the
    // printer.
    for (const href of [
      'https://cdn.example.com/logo.png',
      'javascript:alert(1)',
      '/uploads/logo.png',
    ]) {
      const svg = renderQrSvg(URL_UNDER_TEST, design({ code_logo: true }), {
        logoDataUrl: href,
      })
      expect(svg, href).not.toContain('<image')
    }
  })

  it('sizes the knock-out plate larger than the logo it protects', () => {
    const svg = parse(
      renderQrSvg(
        URL_UNDER_TEST,
        design({ code_logo: true, code_logo_scale_pct: 20 }),
        {
          logoDataUrl: 'data:image/png;base64,AAA',
        }
      )
    )
    const rects = svg.querySelectorAll('rect')
    const plate = Number(rects[rects.length - 1].getAttribute('width'))
    const logo = Number(svg.querySelector('image')?.getAttribute('width'))
    expect(plate).toBeGreaterThan(logo)
  })
})

describe('buildQrMatrix', () => {
  it('agrees with the encoder it wraps', () => {
    const raw = QRCode.create(URL_UNDER_TEST, { errorCorrectionLevel: 'Q' })
    const m = buildQrMatrix(URL_UNDER_TEST, 'Q')
    expect(m.size).toBe(raw.modules.size)
    expect(m.get(0, 0)).toBe(raw.modules.get(0, 0))
  })

  it('finds a finder in each of the three corners and nowhere in the middle', () => {
    const m = buildQrMatrix(URL_UNDER_TEST, 'Q')
    expect(m.isFinder(0, 0)).toBe(true)
    expect(m.isFinder(0, m.size - 1)).toBe(true)
    expect(m.isFinder(m.size - 1, 0)).toBe(true)
    // The fourth corner carries an alignment pattern, not a finder — styling it is correct.
    expect(m.isFinder(m.size - 1, m.size - 1)).toBe(false)
    expect(m.isFinder(Math.floor(m.size / 2), Math.floor(m.size / 2))).toBe(
      false
    )
  })
})
