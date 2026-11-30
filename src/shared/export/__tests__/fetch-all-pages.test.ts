import { describe, expect, it, vi } from 'vitest'

import type { OffsetPageDTO } from '@/core/types/api'

import { createLimiter } from '../concurrency'
import { fetchAllPages } from '../fetch-all-pages'

/**
 * Paging is the part of the export a user experiences as "slow", and the part that talks to a
 * shared backend — so it needs to be provably right about three things: it returns every row in
 * order, it stops when told to, and it never lets its own parallelism off the leash.
 */

type Row = { id: number }

function pager(total: number, opts: { reportTotal?: boolean } = {}) {
  const seen: number[] = []
  const fetchPage = async (page: number, limit: number) => {
    seen.push(page)
    const start = (page - 1) * limit
    const items: Row[] = Array.from(
      { length: Math.max(0, Math.min(limit, total - start)) },
      (_, i) => ({ id: start + i })
    )
    const pagination: OffsetPageDTO = {
      page,
      limit,
      offset: (page - 1) * limit,
      total: opts.reportTotal === false ? 0 : total,
      pages: Math.ceil(total / limit),
      has_next: start + items.length < total,
      has_prev: page > 1,
    }
    return { items, pagination }
  }
  return { fetchPage, seen }
}

describe('fetchAllPages', () => {
  it('assembles parallel pages in page order, not arrival order', async () => {
    // Later pages resolve FIRST. Anything that pushed rows as they landed would come back
    // shuffled, and a shuffled export re-imports rows against the wrong parents.
    const fetchPage = async (page: number, limit: number) => {
      await new Promise((r) => setTimeout(r, (6 - page) * 5))
      const start = (page - 1) * limit
      return {
        items: Array.from({ length: limit }, (_, i) => ({ id: start + i })),
        pagination: {
          page,
          limit,
          offset: (page - 1) * limit,
          total: 500,
          pages: 5,
          has_next: page < 5,
          has_prev: page > 1,
        } satisfies OffsetPageDTO,
      }
    }

    const res = await fetchAllPages<Row>({ fetchPage, limit: 100 })

    expect(res.rows).toHaveLength(500)
    expect(res.rows.map((r) => r.id)).toEqual(
      Array.from({ length: 500 }, (_, i) => i)
    )
  })

  it('reads every row of a multi-page entity', async () => {
    const { fetchPage, seen } = pager(2036)
    const res = await fetchAllPages<Row>({ fetchPage, limit: 500 })

    expect(res.rows).toHaveLength(2036)
    expect(res.total).toBe(2036)
    expect(res.truncated).toBe(false)
    // 2036 rows at 500 a page is five requests. That is the whole point of the bulk limit: at
    // 100 it would be twenty-one.
    expect(seen).toHaveLength(5)
  })

  it('falls back to the serial has_next walk when the server reports no total', async () => {
    const { fetchPage, seen } = pager(1200, { reportTotal: false })
    const res = await fetchAllPages<Row>({ fetchPage, limit: 500 })

    expect(res.rows).toHaveLength(1200)
    expect(res.total).toBe(1200)
    expect(seen).toEqual([1, 2, 3])
  })

  it('finishes the tail when total was stale and the pages came back short', async () => {
    // The server claims 1 000 rows, then keeps answering past the page count that implies —
    // what happens when rows are written while an export is running.
    let claimed = 1000
    const fetchPage = async (page: number, limit: number) => {
      const start = (page - 1) * limit
      const realTotal = 1500
      const items = Array.from(
        { length: Math.max(0, Math.min(limit, realTotal - start)) },
        (_, i) => ({ id: start + i })
      )
      claimed = realTotal
      return {
        items,
        pagination: {
          page,
          limit,
          offset: (page - 1) * limit,
          total: page === 1 ? 1000 : claimed,
          pages: 2,
          has_next: start + items.length < realTotal,
          has_prev: page > 1,
        } satisfies OffsetPageDTO,
      }
    }

    const res = await fetchAllPages<Row>({ fetchPage, limit: 500 })
    expect(res.rows).toHaveLength(1500)
  })

  it('caps at maxRows and says so rather than returning a silent prefix', async () => {
    const { fetchPage } = pager(5000)
    const res = await fetchAllPages<Row>({
      fetchPage,
      limit: 500,
      maxRows: 1000,
    })

    expect(res.rows).toHaveLength(1000)
    expect(res.truncated).toBe(true)
    expect(res.total).toBe(5000)
  })

  it('resolves cleanly when aborted instead of throwing AbortError', async () => {
    const controller = new AbortController()
    const fetchPage = async (page: number, limit: number) => {
      if (page > 1) {
        controller.abort()
        const err = new Error('aborted')
        err.name = 'AbortError'
        throw err
      }
      return {
        items: Array.from({ length: limit }, (_, i) => ({ id: i })),
        pagination: {
          page,
          limit,
          offset: (page - 1) * limit,
          total: 5000,
          pages: 10,
          has_next: true,
          has_prev: false,
        } satisfies OffsetPageDTO,
      }
    }

    const res = await fetchAllPages<Row>({
      fetchPage,
      limit: 500,
      signal: controller.signal,
    })

    expect(res.aborted).toBe(true)
    expect(res.rows).toHaveLength(500)
  })

  it('propagates a real failure — an abort is a stop, a 500 is not', async () => {
    const fetchPage = async (page: number, limit: number) => {
      if (page > 1) throw new Error('boom')
      return {
        items: Array.from({ length: limit }, (_, i) => ({ id: i })),
        pagination: {
          page,
          limit,
          offset: (page - 1) * limit,
          total: 2000,
          pages: 4,
          has_next: true,
          has_prev: false,
        } satisfies OffsetPageDTO,
      }
    }

    await expect(fetchAllPages<Row>({ fetchPage, limit: 500 })).rejects.toThrow(
      'boom'
    )
  })
})

describe('createLimiter', () => {
  it('never exceeds its slot count, however many tasks are queued', async () => {
    const limiter = createLimiter(3)
    let peak = 0
    const task = () =>
      limiter.run(async () => {
        peak = Math.max(peak, limiter.active)
        await new Promise((r) => setTimeout(r, 5))
      })

    await Promise.all(Array.from({ length: 20 }, task))

    expect(peak).toBe(3)
    expect(limiter.active).toBe(0)
  })

  it('releases the slot when a task throws, or one failure would wedge the pool', async () => {
    const limiter = createLimiter(1)
    await expect(
      limiter.run(async () => {
        throw new Error('nope')
      })
    ).rejects.toThrow('nope')

    expect(limiter.active).toBe(0)
    await expect(limiter.run(async () => 'fine')).resolves.toBe('fine')
  })

  it('refuses a nonsense size rather than deadlocking', () => {
    expect(() => createLimiter(0)).toThrow()
  })
})

describe('progress', () => {
  it('reports a climbing count as pages land', async () => {
    const { fetchPage } = pager(2000)
    const onProgress = vi.fn()

    await fetchAllPages<Row>({ fetchPage, limit: 500, onProgress })

    expect(onProgress).toHaveBeenCalled()
    const counts = onProgress.mock.calls.map(([loaded]) => loaded as number)
    expect(Math.max(...counts)).toBe(2000)
    expect(onProgress.mock.calls.every(([, total]) => total === 2000)).toBe(
      true
    )
  })
})
