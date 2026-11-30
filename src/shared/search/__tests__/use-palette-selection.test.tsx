import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { PaletteItem } from '../types'
import { usePaletteSelection } from '../use-palette-selection'

function item(value: string): PaletteItem {
  return {
    kind: 'nav',
    value,
    label: value,
    sublabel: null,
    route: `/${value}`,
  }
}

describe('usePaletteSelection', () => {
  it('selects the first item once results land, and follows a swapped list', () => {
    const { result, rerender } = renderHook(
      ({ items }: { items: PaletteItem[] }) => usePaletteSelection(items),
      { initialProps: { items: [item('a'), item('b')] } }
    )
    expect(result.current.selected).toBe('a')

    rerender({ items: [item('c'), item('d')] })
    expect(result.current.selected).toBe('c')
  })

  it('preserves a manual selection across a re-render of the SAME list', () => {
    const items = [item('a'), item('b'), item('c')]
    const { result, rerender } = renderHook(
      ({ list }: { list: PaletteItem[] }) => usePaletteSelection(list),
      { initialProps: { list: items } }
    )
    act(() => result.current.setSelected('c'))
    expect(result.current.selected).toBe('c')

    // A NEW array reference, same items — as `allItems` churns from an unrelated re-render.
    rerender({ list: [...items] })
    expect(result.current.selected).toBe('c')
  })

  it('clears the selection when the list empties', () => {
    const { result, rerender } = renderHook(
      ({ items }: { items: PaletteItem[] }) => usePaletteSelection(items),
      { initialProps: { items: [item('a')] } }
    )
    expect(result.current.selected).toBe('a')
    rerender({ items: [] })
    expect(result.current.selected).toBe('')
  })

  it('reset settles back on the first item', () => {
    const items = [item('a'), item('b')]
    const { result } = renderHook(() => usePaletteSelection(items))
    act(() => result.current.setSelected('b'))
    expect(result.current.selected).toBe('b')

    act(() => result.current.reset())
    expect(result.current.selected).toBe('a')
  })
})
