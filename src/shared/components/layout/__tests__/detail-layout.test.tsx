import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { DetailLayout, type DetailSection } from '../detail-layout'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}))

function sections(): DetailSection[] {
  return [
    { id: 'overview', label: 'Overview', content: <div>Overview body</div> },
    { id: 'history', label: 'History', content: <div>History body</div> },
  ]
}

describe('DetailLayout — tabbed mode', () => {
  it('uncontrolled: falls back to defaultTab and switches on click', async () => {
    const user = userEvent.setup()
    render(
      <DetailLayout
        title="Item"
        tabbed
        sections={sections()}
        defaultTab="history"
      />
    )

    expect(screen.getByText('History body')).toBeInTheDocument()
    expect(screen.queryByText('Overview body')).not.toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Overview' }))
    expect(screen.getByText('Overview body')).toBeInTheDocument()
  })

  it('controlled: renders the given tab and calls onTabChange instead of switching itself', async () => {
    const user = userEvent.setup()
    const onTabChange = vi.fn()
    const { rerender } = render(
      <DetailLayout
        title="Item"
        tabbed
        sections={sections()}
        tab="overview"
        onTabChange={onTabChange}
      />
    )

    expect(screen.getByText('Overview body')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'History' }))
    expect(onTabChange).toHaveBeenCalledWith('history')
    // Controlled: content does not switch until the parent re-renders with the new `tab`.
    expect(screen.getByText('Overview body')).toBeInTheDocument()

    rerender(
      <DetailLayout
        title="Item"
        tabbed
        sections={sections()}
        tab="history"
        onTabChange={onTabChange}
      />
    )
    expect(screen.getByText('History body')).toBeInTheDocument()
  })
})
