/**
 * Ensures the Lao webfont is actually loaded before a canvas draws it.
 *
 * A canvas created with `document.createElement('canvas')` resolves `ctx.font` against the
 * document that created it — the app document, which already declares the Lao faces in
 * `src/styles/fonts.css` (family `"Noto Sans"`, `unicode-range: U+0E80-0EFF`, three weights).
 * Unlike a print iframe, which starts as a FRESH document with no stylesheet, this canvas does
 * not need the faces re-injected — the
 * canvas need not even be attached to the DOM for `ctx.font` to resolve them, only the document
 * that owns it needs the `@font-face` rules, and it already does.
 *
 * What it DOES need: `ctx.fillText` does not block on webfont load. Draw before the font is
 * ready and you silently get a fallback — tofu on Windows, or (worse, because it looks correct
 * locally) a substitute system Lao font with different metrics on macOS. `document.fonts.load`
 * is the only thing that actually waits.
 */
export async function prepareLabelFonts(
  texts: readonly string[]
): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return
  const sample = texts.join(' ')
  if (sample.trim() === '') return

  const weights = ['400', '500', '600']
  // The size in the spec is irrelevant to which face loads — `document.fonts.load` matches by
  // family + weight + style, not size, so one nominal size per weight covers every field size
  // this renderer ever draws. The second argument (the text) IS load-bearing: it's what
  // selects which `unicode-range` subset gets fetched, which is what pulls the Lao woff2s.
  await Promise.allSettled(
    weights.map((weight) =>
      document.fonts.load(`${weight} 16px "Noto Sans"`, sample)
    )
  )
  await document.fonts.ready
}
