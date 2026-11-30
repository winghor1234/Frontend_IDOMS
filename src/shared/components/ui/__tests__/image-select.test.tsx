import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import {
  findImageSelectOption,
  ImageSelect,
  type ImageSelectGroup,
  imageSelectSearchValue,
} from '../image-select'

/**
 * The pure helpers are tested directly, matching the other files in this folder. The two render
 * cases below exist because they pin behaviour that is not in any function: cmdk filters on the
 * string `imageSelectSearchValue` builds rather than on what the tile renders, and an option with
 * no artwork must still produce a tile rather than a broken image.
 */

beforeAll(() => {
  // cmdk observes its list to size the popover, and jsdom ships no ResizeObserver. Stubbed here
  // rather than in `vitest.setup.ts` so the rest of the suite keeps failing loudly if it starts
  // depending on a real one.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  // Same story: cmdk scrolls the highlighted item into view on every keystroke.
  Element.prototype.scrollIntoView ??= () => {}
})

const GROUPS: ImageSelectGroup[] = [
  {
    id: 'hot',
    heading: 'Hot drinks',
    options: [
      {
        value: 'coffee',
        label: 'Coffee',
        imageUrl: '/coffee.png',
        keywords: 'espresso',
      },
      { value: 'tea', label: 'Tea', imageUrl: '/tea.png' },
    ],
  },
  {
    id: 'other',
    heading: 'Other',
    options: [{ value: 'dry_goods', label: 'Dry goods', imageUrl: null }],
  },
]

describe('imageSelectSearchValue', () => {
  it('folds the value, label and keywords into one string', () => {
    expect(
      imageSelectSearchValue({
        value: 'coffee',
        label: 'Coffee',
        imageUrl: null,
        keywords: 'espresso',
      })
    ).toBe('coffee Coffee espresso')
  })

  it('tolerates an option with no keywords', () => {
    expect(
      imageSelectSearchValue({ value: 'tea', label: 'Tea', imageUrl: null })
    ).toBe('tea Tea ')
  })
})

describe('findImageSelectOption', () => {
  it('looks across every group', () => {
    expect(findImageSelectOption(GROUPS, 'dry_goods')?.label).toBe('Dry goods')
  })

  it('returns undefined for an empty or unknown value', () => {
    expect(findImageSelectOption(GROUPS, '')).toBeUndefined()
    expect(findImageSelectOption(GROUPS, 'nope')).toBeUndefined()
  })
})

describe('ImageSelect', () => {
  it('finds an option by a keyword its label does not contain', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <ImageSelect
        value=""
        onValueChange={onValueChange}
        groups={GROUPS}
        placeholder="Pick one"
        searchPlaceholder="Search…"
        emptyMessage="Nothing found"
      />
    )

    await user.click(screen.getByRole('combobox'))
    await user.type(screen.getByPlaceholderText('Search…'), 'espresso')

    expect(screen.queryByText('Tea')).toBeNull()
    await user.click(screen.getByText('Coffee'))
    expect(onValueChange).toHaveBeenCalledWith('coffee')
  })

  it('renders a tile, but no image, for an option without artwork', async () => {
    const user = userEvent.setup()
    render(
      <ImageSelect
        value=""
        onValueChange={vi.fn()}
        groups={GROUPS}
        searchPlaceholder="Search…"
        emptyMessage="Nothing found"
      />
    )

    await user.click(screen.getByRole('combobox'))

    expect(screen.getByText('Dry goods')).toBeTruthy()
    // Queried from the DOM, not by role: these images are `aria-hidden` decoration next to a
    // visible label, so they are deliberately absent from the accessibility tree.
    const sources = [...document.querySelectorAll('img')].map((el) =>
      el.getAttribute('src')
    )
    expect(sources).toEqual(['/coffee.png', '/tea.png'])
  })
})
