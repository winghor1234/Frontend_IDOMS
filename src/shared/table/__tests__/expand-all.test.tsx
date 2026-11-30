import type { ColumnDef } from '@tanstack/react-table'
import { act, render, renderHook, screen } from '@testing-library/react'
import { beforeAll, describe, expect, it } from 'vitest'

import { DataTable } from '../data-table'
import { useExpandAll } from '../use-expand-all'

// `DataTable` renders a card list instead of a table below the mobile breakpoint, and
// jsdom ships no `matchMedia` for `useIsMobile` to read.
beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
})

type Node = { id: string; name: string; kids?: Node[] }

const group = (id: string, kids = 1): Node => ({
  id: `g:${id}`,
  name: id,
  kids: Array.from({ length: kids }, (_, i) => ({
    id: `${id}-${i}`,
    name: id,
  })),
})

const subRowsOf = (node: Node) => node.kids
const keyOf = (node: Node) => node.id

const page1 = [group('alpha'), group('beta')]
const page2 = [group('gamma'), group('delta')]

const columns: ColumnDef<Node, unknown>[] = [
  {
    id: 'name',
    header: 'Name',
    cell: ({ row }) => <span>{row.original.name}</span>,
  },
]

// react-i18next with no initialised instance echoes the key back, so the control's
// accessible name is the key itself.
const EXPAND_ALL = 'dataTable.expandAll'
const COLLAPSE_ALL = 'dataTable.collapseAll'

describe('useExpandAll', () => {
  const setup = (data: Node[]) =>
    renderHook(
      ({ rows }) =>
        useExpandAll({
          data: rows,
          getSubRows: subRowsOf,
          keyExtractor: keyOf,
        }),
      { initialProps: { rows: data } }
    )

  it('never writes the literal `true` ExpandedState', () => {
    // TanStack's own `toggleAllRowsExpanded` calls `setExpanded(true)`, which this table
    // cannot use: a single row collapsed out of `true` does not reliably re-derive to a
    // per-row record, and `true` never resets when `data` changes. Anyone "simplifying"
    // to the built-in should fail here. See the docblock on `computeExpandedAll`.
    const { result } = setup(page1)

    act(() => result.current.toggleExpandAll())

    expect(result.current.expanded).not.toBe(true)
    expect(result.current.expanded).toEqual({ 'g:alpha': true, 'g:beta': true })
  })

  it('reports how many of the page groups are open', () => {
    const { result } = setup(page1)
    expect(result.current.groupCount).toBe(2)
    expect(result.current.expandedCount).toBe(0)
    expect(result.current.isAllExpanded).toBe(false)

    act(() => result.current.toggleExpandAll())
    expect(result.current.expandedCount).toBe(2)
    expect(result.current.isAllExpanded).toBe(true)

    act(() => result.current.toggleExpandAll())
    expect(result.current.expanded).toEqual({})
    expect(result.current.expandedCount).toBe(0)
  })

  it('carries "expand all" onto the next page, and stops once collapsed', () => {
    const { result, rerender } = setup(page1)

    act(() => result.current.toggleExpandAll())
    rerender({ rows: page2 })

    // Page 2's groups open on arrival, and page 1's keys are kept so paging back still
    // shows them open.
    expect(result.current.expanded).toEqual({
      'g:alpha': true,
      'g:beta': true,
      'g:gamma': true,
      'g:delta': true,
    })
    expect(result.current.isAllExpanded).toBe(true)

    act(() => result.current.toggleExpandAll())
    rerender({ rows: page1 })
    expect(result.current.expanded).toEqual({})
  })
})

describe('DataTable expand-all strip', () => {
  it('is absent when the table has no sub-rows', () => {
    // Covers every ungrouped call site in the app in one assertion.
    render(<DataTable columns={columns} data={page1} keyExtractor={keyOf} />)

    expect(screen.queryByRole('button', { name: EXPAND_ALL })).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('expands every group and flips its label', () => {
    render(
      <DataTable
        columns={columns}
        data={page1}
        keyExtractor={keyOf}
        getSubRows={subRowsOf}
        renderGroupRow={(row) => <span>{row.original.name}</span>}
      />
    )

    // 2 group rows only.
    expect(screen.getAllByRole('row')).toHaveLength(3) // + header
    act(() => screen.getByRole('button', { name: EXPAND_ALL }).click())

    // 2 groups + 2 sub-rows.
    expect(screen.getAllByRole('row')).toHaveLength(5)
    expect(screen.queryByRole('button', { name: COLLAPSE_ALL })).not.toBeNull()
    expect(screen.queryByRole('button', { name: EXPAND_ALL })).toBeNull()
  })

  it('keeps expansion when a new `data` array arrives with the same ids', () => {
    // Row ids are content-derived, so refetching a page must not silently collapse it.
    // This behaviour is load-bearing and was previously untested.
    const props = {
      columns,
      keyExtractor: keyOf,
      getSubRows: subRowsOf,
      renderGroupRow: (row: { original: Node }) => (
        <span>{row.original.name}</span>
      ),
    }
    const { rerender } = render(<DataTable {...props} data={page1} />)

    act(() => screen.getByRole('button', { name: EXPAND_ALL }).click())
    expect(screen.getAllByRole('row')).toHaveLength(5)

    rerender(<DataTable {...props} data={[group('alpha'), group('beta')]} />)
    expect(screen.getAllByRole('row')).toHaveLength(5)
  })
})
