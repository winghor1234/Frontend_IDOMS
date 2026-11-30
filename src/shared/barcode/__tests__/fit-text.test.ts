import { describe, expect, it } from 'vitest'

import { fitText, graphemesOf, sniffScriptLocale, wrapText } from '../fit-text'

/** 10px per code point — deterministic and enough to exercise truncation math without a real
 * canvas, which jsdom doesn't provide. */
const measure = (text: string) => text.length * 10

describe('fitText', () => {
  it('returns the text unchanged when it already fits', () => {
    expect(fitText('SKU-01', 200, measure)).toBe('SKU-01')
  })

  it('truncates with an ellipsis when it overflows', () => {
    const result = fitText('Takeaway boxes Eco 750ml', 100, measure)
    expect(result.endsWith('…')).toBe(true)
    expect(measure(result)).toBeLessThanOrEqual(100)
  })

  it('returns empty string when even the ellipsis does not fit', () => {
    expect(fitText('hello', 5, measure)).toBe('')
  })

  it('keeps Lao combining marks attached to their base consonant when truncating', () => {
    // "ກ່ອງໃສ່ອາຫານ" — truncate tightly and confirm no cluster is split mid-character.
    const text = 'ກ່ອງໃສ່ອາຫານ (Takeaway boxes)'
    const clusters = graphemesOf(text)
    const tight = fitText(
      text,
      measure(`${clusters.slice(0, 5).join('')}…`),
      measure
    )
    // Every grapheme in the result must be one that also appears as a whole cluster in the
    // source — proof no combining mark was separated from its base.
    const resultClusters = graphemesOf(tight.replace(/…$/, ''))
    for (const c of resultClusters) expect(clusters).toContain(c)
  })
})

describe('sniffScriptLocale', () => {
  it('detects Lao script', () => {
    expect(sniffScriptLocale('ກ່ອງໃສ່ອາຫານ')).toBe('lo')
  })

  it('detects Thai script', () => {
    expect(sniffScriptLocale('กล่องใส่อาหาร')).toBe('th')
  })

  it('returns undefined for Latin text', () => {
    expect(sniffScriptLocale('Takeaway boxes')).toBeUndefined()
  })
})

describe('wrapText', () => {
  it('wraps onto multiple lines within the width budget', () => {
    const lines = wrapText('Takeaway boxes Eco 750ml Pack', 150, measure, 2)
    expect(lines.length).toBeLessThanOrEqual(2)
    for (const line of lines) expect(measure(line)).toBeLessThanOrEqual(150)
  })

  it('ellipsizes the final line when content exceeds maxLines', () => {
    const lines = wrapText(
      'one two three four five six seven eight',
      80,
      measure,
      2
    )
    expect(lines).toHaveLength(2)
    expect(lines[1]?.endsWith('…')).toBe(true)
  })

  it('splits an unbroken run with no spaces (Lao has none) across lines', () => {
    const lines = wrapText('ກ່ອງໃສ່ອາຫານເອໂຄແບບພິເສດ', 60, measure, 3)
    expect(lines.length).toBeGreaterThan(1)
    for (const line of lines) expect(measure(line)).toBeLessThanOrEqual(60)
  })

  it('returns an empty array for blank input', () => {
    expect(wrapText('   ', 100, measure, 2)).toEqual([])
  })

  it('never returns more lines than maxLines', () => {
    const lines = wrapText('a b c d e f g h i j k l m n o p', 30, measure, 1)
    expect(lines).toHaveLength(1)
  })
})
