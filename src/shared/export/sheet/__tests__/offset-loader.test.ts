import { describe, expect, it } from 'vitest'

import { offsetLoader } from '../load'

/**
 * The one genuinely new piece of paging logic the export has.
 *
 * `GET /users` is a platform route: offset-based, and answering the bare `{ items, total }` shape
 * with no `pagination` block. `offsetLoader` translates the page loop's 1-indexed `page` into an
 * `offset` and synthesises the `has_next` the loop reads. Both are easy to get subtly wrong in a
 * way nothing else would catch — an off-by-one on `offset` silently re-fetches page 1 forever, and
 * a wrong `has_next` truncates the export at one page while reporting a full `total`.
 */

type Row = { id: number }

function platformList(total: number) {
  const calls: { limit: number; offset: number }[] = []
  const list = async (params: { limit: number; offset: number }) => {
    calls.push(params)
    const items: Row[] = Array.from(
      { length: Math.max(0, Math.min(params.limit, total - params.offset)) },
      (_, i) => ({ id: params.offset + i })
    )
    return { items, total }
  }
  return { list, calls }
}

describe('offsetLoader', () => {
  it('walks page → offset and returns every row in order', async () => {
    const { list, calls } = platformList(250)
    const result = await offsetLoader<Row>(list, 100)({})

    expect(result.total).toBe(250)
    expect(result.truncated).toBe(false)
    expect(result.rows).toHaveLength(250)
    expect((result.rows as Row[]).map((row) => row.id)).toEqual(
      Array.from({ length: 250 }, (_, i) => i)
    )
    // Three pages at 0 / 100 / 200 — never a fourth, which is what a wrong `has_next` produces.
    expect(calls.map((call) => call.offset).sort((a, b) => a - b)).toEqual([
      0, 100, 200,
    ])
    expect(calls.every((call) => call.limit === 100)).toBe(true)
  })

  it('stops after one request when the first page is the whole list', async () => {
    const { list, calls } = platformList(40)
    const result = await offsetLoader<Row>(list, 100)({})

    expect(result.rows).toHaveLength(40)
    expect(calls).toHaveLength(1)
  })

  it('reports an empty list without asking for a second page', async () => {
    const { list, calls } = platformList(0)
    const result = await offsetLoader<Row>(list, 100)({})

    expect(result.rows).toHaveLength(0)
    expect(result.total).toBe(0)
    expect(calls).toHaveLength(1)
  })

  it('reports progress against the server total', async () => {
    const { list } = platformList(250)
    const seen: [number, number][] = []
    await offsetLoader<Row>(
      list,
      100
    )({
      onProgress: (loaded, total) => seen.push([loaded, total]),
    })

    expect(seen.length).toBeGreaterThan(0)
    expect(seen.every(([, total]) => total === 250)).toBe(true)
    expect(seen.at(-1)?.[0]).toBe(250)
  })
})
