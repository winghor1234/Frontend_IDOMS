import { describe, expect, it } from 'vitest'

import {
  inlineFields,
  partitionRowIssues,
  patternOf,
  type RowVisibility,
} from '../partition'

/**
 * Placement is an allow-list, and the invariant that matters is that NOTHING is ever lost: a problem
 * either finds an input to sit under or comes back for the row banner. A message that reaches
 * neither is a row the operator cannot fix and cannot see why.
 */

const issue = (field?: string, tag = 'x') => ({ field, tag })

const INLINE = inlineFields([
  'name',
  'branches',
  'conversion_factor',
  'variants.#.name',
])

const OPEN: RowVisibility = { rowOpen: true }
const CLOSED: RowVisibility = { rowOpen: false }
const FACTOR_HIDDEN: RowVisibility = {
  rowOpen: true,
  hidden: new Set(['conversion_factor']),
}

describe('patternOf', () => {
  it('normalises every index segment, so one entry covers every row of a sub-table', () => {
    expect(patternOf('variants.3.name')).toBe('variants.#.name')
    expect(patternOf('a.0.b.12.c')).toBe('a.#.b.#.c')
  })

  it('leaves a flat column alone', () => {
    expect(patternOf('conversion_factor')).toBe('conversion_factor')
  })
})

describe('partitionRowIssues — where a problem goes', () => {
  it('places a rendered column under its own control, keyed absolutely', () => {
    const { byField, orphans } = partitionRowIssues(
      3,
      [issue('name')],
      INLINE,
      OPEN
    )

    expect([...byField.keys()]).toEqual(['rows.3.name'])
    expect(orphans).toEqual([])
  })

  it('places an indexed field, matched through its pattern', () => {
    const { byField } = partitionRowIssues(
      0,
      [issue('variants.2.name')],
      INLINE,
      OPEN
    )

    expect([...byField.keys()]).toEqual(['rows.0.variants.2.name'])
  })

  it('keeps a column the card does not render in the banner', () => {
    const { byField, orphans } = partitionRowIssues(
      0,
      [issue('opening_stock')],
      INLINE,
      OPEN
    )

    expect(byField.size).toBe(0)
    expect(orphans).toHaveLength(1)
  })

  it('sends everything to the banner while the row is collapsed', () => {
    const { byField, orphans } = partitionRowIssues(
      0,
      [issue('name'), issue('branches')],
      INLINE,
      CLOSED
    )

    expect(byField.size).toBe(0)
    expect(orphans).toHaveLength(2)
  })

  it('joins two issues on one field rather than letting one win', () => {
    const { byField } = partitionRowIssues(
      1,
      [issue('name', 'required'), issue('name', 'tooLong')],
      INLINE,
      OPEN
    )

    expect(byField.get('rows.1.name')?.map((i) => i.tag)).toEqual([
      'required',
      'tooLong',
    ])
  })
})

describe('partitionRowIssues — visibility', () => {
  /**
   * The case this exists for: measurement-units hides `conversion_factor` when the family is
   * `pack`, and two of its three server rejections point at that input. Handing one to an unmounted
   * control deletes it from the screen.
   */
  it('banners a field the row is currently hiding, and places it once shown', () => {
    const hidden = partitionRowIssues(
      0,
      [issue('conversion_factor')],
      INLINE,
      FACTOR_HIDDEN
    )
    const shown = partitionRowIssues(
      0,
      [issue('conversion_factor')],
      INLINE,
      OPEN
    )

    expect(hidden.orphans).toHaveLength(1)
    expect(hidden.byField.size).toBe(0)
    expect([...shown.byField.keys()]).toEqual(['rows.0.conversion_factor'])
  })

  it('does not let a hidden field affect its siblings', () => {
    const { byField } = partitionRowIssues(
      0,
      [issue('conversion_factor'), issue('name')],
      INLINE,
      FACTOR_HIDDEN
    )

    expect([...byField.keys()]).toEqual(['rows.0.name'])
  })
})

describe('partitionRowIssues — nothing is ever swallowed', () => {
  it('banners an issue with no field at all', () => {
    const { orphans } = partitionRowIssues(0, [issue(undefined)], INLINE, OPEN)

    expect(orphans).toHaveLength(1)
  })

  /**
   * A new validator rule naming a column nobody added to the allow-list must be VISIBLE, not
   * dropped. Degrading to the banner is what makes the allow-list safe to forget about.
   */
  it('banners an unrecognised field rather than dropping it', () => {
    const { byField, orphans } = partitionRowIssues(
      0,
      [issue('a_column_nobody_listed')],
      INLINE,
      OPEN
    )

    expect(byField.size).toBe(0)
    expect(orphans).toHaveLength(1)
  })

  it('accounts for every issue, whatever the mix', () => {
    const issues = [
      issue('name'),
      issue(undefined),
      issue('variants.0.name'),
      issue('opening_stock'),
      issue('conversion_factor'),
      issue('name', 'second'),
    ]

    for (const visibility of [OPEN, CLOSED, FACTOR_HIDDEN]) {
      const { byField, orphans } = partitionRowIssues(
        0,
        issues,
        INLINE,
        visibility
      )
      const placed = [...byField.values()].reduce(
        (n, items) => n + items.length,
        0
      )
      expect(placed + orphans.length).toBe(issues.length)
    }
  })
})
