import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { Command, CommandList } from '@/shared/components/ui/command'

import { PaletteRow } from '../PaletteRow'
import type { PaletteItem } from '../types'

// cmdk measures and scrolls; jsdom has neither.
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  Element.prototype.scrollIntoView ??= () => {}
})

const USERS: PaletteItem = {
  kind: 'nav',
  value: 'nav:/platform/users',
  label: 'Users',
  sublabel: 'Platform',
  icon: 'Users',
  route: '/platform/users',
}

function renderRow(item: PaletteItem, query = '', onSelect = vi.fn()) {
  render(
    <Command shouldFilter={false}>
      <CommandList>
        <PaletteRow item={item} query={query} onSelect={onSelect} />
      </CommandList>
    </Command>
  )
  return onSelect
}

describe('PaletteRow', () => {
  it('renders the label on line one and the section it lives in on line two', () => {
    renderRow(USERS)

    const option = screen.getByRole('option')
    within(option).getByText('Users')
    within(option).getByText('Platform')
  })

  it('renders a row with no sublabel as a single line', () => {
    renderRow({ ...USERS, sublabel: null })

    expect(
      within(screen.getByRole('option')).queryByText('Platform')
    ).toBeNull()
  })

  it('highlights the matched part of the label and keeps the text intact', () => {
    renderRow(USERS, 'ser')

    const option = screen.getByRole('option')
    expect(within(option).getByText('ser').tagName).toBe('MARK')
    expect(option.textContent).toContain('Users')
  })

  it('hands the whole item to onSelect', async () => {
    const onSelect = renderRow(USERS)

    await userEvent.click(screen.getByRole('option'))

    expect(onSelect).toHaveBeenCalledWith(USERS)
  })

  it('falls back to a default icon for an unknown icon name', () => {
    renderRow({ ...USERS, icon: 'NoSuchIcon' })

    expect(screen.getByRole('option').querySelector('svg')).not.toBeNull()
  })
})
