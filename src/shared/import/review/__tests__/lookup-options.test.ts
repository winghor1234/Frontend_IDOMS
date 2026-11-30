import { describe, expect, it } from 'vitest'

import { labelledUnion, unionNames } from '../lookup-options'

/**
 * The invented value has to stay visible AND be marked. Unmarked, it sits in the dropdown looking
 * exactly like one of the org's own; absent, the control renders a greyed "Select…" while the row is
 * rejected for that very value, and the operator cannot tell a bad cell from an empty one.
 */

describe('unionNames', () => {
  it('appends what the sheet invented and reports which those are', () => {
    const { names, fromFile } = unionNames(
      ['Vientiane', 'Pakse'],
      ['Vientiane', 'Nowhere']
    )

    expect(names.map((record) => record.name)).toEqual([
      'Vientiane',
      'Pakse',
      'Nowhere',
    ])
    expect([...fromFile]).toEqual(['Nowhere'])
  })

  /**
   * The case-fold fix. The org is the authority on how its branch is spelled and the server resolves
   * names case-insensitively, so an exact-match union would offer `main branch` beside
   * `Main Branch` — one of them marked "from file" — and ask the operator to choose between two
   * spellings of one thing.
   */
  it('folds case, keeping the ORG spelling and marking nothing', () => {
    const { names, fromFile } = unionNames(['Main Branch'], ['main branch'])

    expect(names.map((record) => record.name)).toEqual(['Main Branch'])
    expect(fromFile.size).toBe(0)
  })

  it('dedupes repeats within the file itself', () => {
    const { names } = unionNames([], ['Nowhere', 'Nowhere', 'NOWHERE'])

    expect(names.map((record) => record.name)).toEqual(['Nowhere'])
  })

  it('ignores blank cells', () => {
    const { names } = unionNames(['Pakse'], ['', 'Pakse'])

    expect(names.map((record) => record.name)).toEqual(['Pakse'])
  })

  it('leaves the org list untouched when the sheet invents nothing', () => {
    const { names, fromFile } = unionNames(['Pakse'], ['Pakse'])

    expect(names.map((record) => record.name)).toEqual(['Pakse'])
    expect(fromFile.size).toBe(0)
  })
})

describe('labelledUnion', () => {
  it('marks only the invented ones', () => {
    expect(labelledUnion(['Pakse'], ['Nowhere'], 'from file')).toEqual([
      { value: 'Pakse', label: 'Pakse' },
      { value: 'Nowhere', label: 'Nowhere · from file' },
    ])
  })

  /**
   * The key half is what a `RelationPairField` writes into the `*_barcode` cell when the operator
   * picks a name — a declared name has none, and offering one would put a code in the sheet for a
   * record nothing has written yet.
   */
  it('carries each record’s machine key, and none for a declared name', () => {
    expect(
      labelledUnion(
        [{ name: 'Pakse', key: 'BR-PAKSE' }, { name: 'Luang Prabang' }],
        ['Nowhere'],
        'from file'
      )
    ).toEqual([
      { value: 'Pakse', label: 'Pakse', key: 'BR-PAKSE' },
      { value: 'Luang Prabang', label: 'Luang Prabang' },
      { value: 'Nowhere', label: 'Nowhere · from file' },
    ])
  })

  it('keeps the raw name as the VALUE, so the label never reaches the payload', () => {
    const [option] = labelledUnion([], ['Nowhere'], 'from file')

    expect(option?.value).toBe('Nowhere')
  })
})
