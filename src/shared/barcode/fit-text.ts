/**
 * Grapheme-safe measure-then-truncate/wrap for label text.
 *
 * `measure` is injected rather than bound to a `CanvasRenderingContext2D` on purpose: jsdom (the
 * environment this app's Vitest suite runs under) has no canvas 2D context, so a `ctx`-bound
 * version would be entirely untestable. The renderer passes `(s) => ctx.measureText(s).width`;
 * tests pass a synthetic width function.
 */
export type Measure = (text: string) => number

const DEFAULT_ELLIPSIS = '…'

function hasSegmenter(): boolean {
  return (
    typeof Intl !== 'undefined' &&
    typeof (Intl as unknown as { Segmenter?: unknown }).Segmenter === 'function'
  )
}

/**
 * Splits into extended grapheme clusters. Lao vowel signs (U+0EB0–0EBD) and tone marks
 * (U+0EC8–0ECD) are separate code points from their base consonant, so both `.slice()`
 * (UTF-16 code units) and `Array.from()` (code points) risk orphaning a floating mark off its
 * base — a truncated Lao name can render as a mark with no letter under it. Falls back to
 * code-point splitting on engines without `Intl.Segmenter`, a purely defensive branch: every
 * runtime this app ships to has had it for years.
 */
export function graphemesOf(text: string): string[] {
  if (hasSegmenter()) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    return Array.from(segmenter.segment(text), (s) => s.segment)
  }
  return Array.from(text)
}

/**
 * Sniffs the CONTENT's script, not the UI language — a Lao item name can appear while the
 * operator's interface is set to English. Grapheme splitting is locale-independent, so only
 * word wrapping (`wrapText`) needs this.
 */
export function sniffScriptLocale(text: string): string | undefined {
  if (/[຀-໿]/.test(text)) return 'lo'
  if (/[฀-๿]/.test(text)) return 'th'
  return undefined
}

/**
 * Truncates `text` to fit `maxPx`, grapheme-safe, appending `ellipsis` only when truncated.
 * Binary-searches the cluster count rather than re-measuring every prefix, since this runs once
 * per field per label and a bulk export can mean 500 of them.
 */
export function fitText(
  text: string,
  maxPx: number,
  measure: Measure,
  ellipsis: string = DEFAULT_ELLIPSIS
): string {
  if (maxPx <= 0) return ''
  if (measure(text) <= maxPx) return text

  const clusters = graphemesOf(text)
  if (measure(ellipsis) >= maxPx) return ''

  let lo = 0
  let hi = clusters.length
  const fits = (count: number) =>
    measure(clusters.slice(0, count).join('') + ellipsis) <= maxPx
  while (lo < hi) {
    const mid = Math.floor((lo + hi + 1) / 2)
    if (fits(mid)) lo = mid
    else hi = mid - 1
  }
  return lo <= 0 ? '' : clusters.slice(0, lo).join('') + ellipsis
}

/** Word segments for wrapping. Word-granularity `Intl.Segmenter` does dictionary-based
 * segmentation for Lao/Thai in evergreen engines — the one case that actually needs a locale,
 * since neither script spaces words. Falls back to grapheme clusters without `Intl.Segmenter`. */
function segmentsFor(text: string, locale?: string): string[] {
  if (hasSegmenter()) {
    const segmenter = new Intl.Segmenter(locale, { granularity: 'word' })
    return Array.from(segmenter.segment(text), (s) => s.segment)
  }
  return graphemesOf(text)
}

/** Splits one overlong word/segment at grapheme boundaries so a single unbroken run (a long
 * Lao compound, a URL) still makes progress across lines instead of overflowing one forever. */
function splitLongSegment(
  seg: string,
  maxPx: number,
  measure: Measure
): string[] {
  const clusters = graphemesOf(seg)
  const pieces: string[] = []
  let piece = ''
  for (const cluster of clusters) {
    const next = piece + cluster
    if (piece === '' || measure(next) <= maxPx) piece = next
    else {
      pieces.push(piece)
      piece = cluster
    }
  }
  if (piece !== '') pieces.push(piece)
  return pieces
}

function greedyWrap(
  segments: string[],
  maxPx: number,
  measure: Measure
): string[] {
  const lines: string[] = []
  let current = ''

  const flush = () => {
    if (current !== '') {
      lines.push(current)
      current = ''
    }
  }

  for (const seg of segments) {
    const candidate = current + seg
    if (measure(candidate) <= maxPx) {
      current = candidate
      continue
    }
    if (current !== '') {
      flush()
      if (measure(seg) <= maxPx) {
        current = seg
        continue
      }
    }
    const pieces = splitLongSegment(seg, maxPx, measure)
    for (let i = 0; i < pieces.length - 1; i++) lines.push(pieces[i])
    current = pieces[pieces.length - 1] ?? ''
  }
  flush()
  return lines
}

/**
 * Wraps `text` to at most `maxLines` lines of `maxPx` width, ellipsizing the final line when
 * more content remains than fits. `locale` defaults to sniffing the content's own script.
 */
export function wrapText(
  text: string,
  maxPx: number,
  measure: Measure,
  maxLines: number,
  locale?: string
): string[] {
  if (maxLines <= 0 || maxPx <= 0) return []
  const trimmed = text.trim()
  if (trimmed === '') return []

  const resolvedLocale = locale ?? sniffScriptLocale(trimmed)
  const segments = segmentsFor(trimmed, resolvedLocale)
  const allLines = greedyWrap(segments, maxPx, measure)

  if (allLines.length <= maxLines) return allLines

  const kept = allLines.slice(0, maxLines - 1)
  const remainder = allLines.slice(maxLines - 1).join('')
  const lastLine = fitText(remainder, maxPx, measure)
  return maxLines === 1 ? [lastLine] : [...kept, lastLine]
}
