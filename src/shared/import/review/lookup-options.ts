export interface LabelledOption {
  value: string
  label: string
  /**
   * The record's MACHINE KEY — its barcode, or its code where the entity is keyed by one.
   *
   * Carried so a review card that renders a relation as a name/key PAIR can fill the key cell
   * from the name the operator picked, which is the only way the key column is usable without
   * leaving the page to look a code up. `undefined` for a record that has none, and for a name
   * the workbook itself declares (nothing has minted its key yet).
   */
  key?: string
}

/** One record a dropdown can offer: what it is called, and the key that identifies it. */
export interface KnownOption {
  name: string
  key?: string | null
}

/**
 * Merge the org's real names with any name the spreadsheet invented, so an unknown value stays
 * visible and editable on its row instead of silently vanishing.
 *
 * A combobox renders `selected ? selected.label : placeholder`, and `selected` is looked up in
 * `options` — so a branch the sheet made up leaves the field reading "Select…" while the row is
 * rejected for that very value. The operator cannot see what their sheet said, or tell a bad cell
 * from an empty one. A multi-select is no better: the invented chip sits there looking exactly like
 * one of the org's own.
 *
 * The extras come back separately so they can be LABELLED — see {@link labelledUnion}.
 *
 * Matching is CASE-INSENSITIVE while the org's own casing is what gets kept. The org is the
 * authority on how its branch is spelled, and the server resolves names case-insensitively; an
 * exact-match union would put `main branch` in the list beside `Main Branch`, one of them marked
 * "from file", and the operator would be asked to choose between two spellings of one thing.
 */
export function unionNames(
  known: readonly (string | KnownOption)[],
  fromRows: readonly string[]
): { names: KnownOption[]; fromFile: ReadonlySet<string> } {
  const records = known.map((entry) =>
    typeof entry === 'string' ? { name: entry } : entry
  )
  const seen = new Set(records.map((record) => record.name.toLowerCase()))
  const extras = fromRows.filter(
    (name) =>
      name && !seen.has(name.toLowerCase()) && seen.add(name.toLowerCase())
  )
  return {
    names: [...records, ...extras.map((name) => ({ name }))],
    fromFile: new Set(extras),
  }
}

/**
 * The org's names plus the sheet's, with the sheet's marked.
 *
 * `suffix` is deliberately NEUTRAL ("from file", not "unknown"): some of these columns are free text
 * server-side and import perfectly well, so accusing a value that is about to work would be a lie.
 * Where the value really is rejected, the dry run says so under the input itself.
 */
export function labelledUnion(
  known: readonly (string | KnownOption)[],
  fromRows: readonly string[],
  suffix: string
): LabelledOption[] {
  const { names, fromFile } = unionNames(known, fromRows)
  return names.map((record) => ({
    value: record.name,
    label: fromFile.has(record.name)
      ? `${record.name} · ${suffix}`
      : record.name,
    // A declared name has no key yet — the record it will become has not been written.
    ...(record.key ? { key: record.key } : {}),
  }))
}
