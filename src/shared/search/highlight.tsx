/**
 * Wrap the matched substring in `<mark>`. Case-insensitive, first occurrence only, and
 * INDEX-BASED — the rendered slices come from the ORIGINAL string, so the output is
 * character-identical to the input.
 *
 * Deliberately NO NFD / diacritic stripping. Lao writes its vowels and tone marks as
 * combining characters; normalising would both mangle the label and desync the offsets
 * from the original text. Same rule, same reason, as `matchesQuery` in `sidebar-sections.ts`.
 *
 * `toLowerCase()` is length-preserving for every script this app ships (Latin and Lao),
 * which is what makes index arithmetic on the original safe. It is NOT universally
 * length-preserving (Turkish `'İ' -> 'i̇'`), so the `i < 0` guard is the degradation path —
 * worst case, nothing highlights, the label still renders correctly.
 */
export function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim()
  if (!q) return <>{text}</>
  const i = text.toLowerCase().indexOf(q.toLowerCase())
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="bg-transparent p-0 font-semibold text-foreground">
        {text.slice(i, i + q.length)}
      </mark>
      {text.slice(i + q.length)}
    </>
  )
}
