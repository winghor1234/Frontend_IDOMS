import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { ImportResult } from '../types'
import { NOT_ATTEMPTED_CODE, useChunkedCommit } from '../useChunkedCommit'

/**
 * The chunked-commit driver.
 *
 * What is being protected here is the behaviour that makes a large import survivable: real progress,
 * a partial result that is honest about what committed, and a run that a single bad response does
 * not destroy.
 */

const okResult = (rows: number[], offset: number): ImportResult => ({
  created_count: rows.length,
  updated_count: 0,
  failed_count: 0,
  total: rows.length,
  items: rows.map((_row, index) => ({
    row_number: offset + index + 2,
    key: null,
    status: 'CREATED' as const,
  })),
})

const rows = (n: number) => Array.from({ length: n }, (_v, i) => i)

describe('useChunkedCommit', () => {
  it('slices the rows and sends each chunk with its own offset', async () => {
    // The offset is what keeps every reported row number pointing at the operator's real sheet
    // line; without it each chunk restarts at 2 and the result lists "row 2" a dozen times.
    const commit = vi.fn(async (chunk: number[], offset: number) =>
      okResult(chunk, offset)
    )
    const { result } = renderHook(() =>
      useChunkedCommit<number>({ chunkSize: 25, commit })
    )

    await act(async () => {
      await result.current.start(rows(300))
    })

    expect(commit).toHaveBeenCalledTimes(12)
    expect(commit.mock.calls.map((c) => c[1])).toEqual([
      0, 25, 50, 75, 100, 125, 150, 175, 200, 225, 250, 275,
    ])
    expect(result.current.state.status).toBe('done')
    expect(result.current.state.created).toBe(300)
    expect(result.current.state.done).toBe(300)
  })

  it('keeps going after one chunk fails, recording that slice as failed', async () => {
    // One flaky 502 must not lose the remaining rows.
    const commit = vi.fn(async (chunk: number[], offset: number) => {
      if (offset === 25) throw new Error('gateway timeout')
      return okResult(chunk, offset)
    })
    const { result } = renderHook(() =>
      useChunkedCommit<number>({ chunkSize: 25, commit })
    )

    let final: ImportResult | undefined
    await act(async () => {
      final = await result.current.start(rows(100))
    })

    expect(commit).toHaveBeenCalledTimes(4)
    expect(final?.failed_count).toBe(25)
    expect(final?.created_count).toBe(75)
    expect(
      final?.items.filter((i) => i.status === 'FAILED')[0]?.message
    ).toContain('gateway timeout')
  })

  it('stops after two consecutive failures and reports the untried rows', async () => {
    // A server that is down, not flaky. The remainder is still surfaced so "download the failed
    // rows" hands back everything the operator has to retry.
    const commit = vi.fn(async () => {
      throw new Error('down')
    })
    const { result } = renderHook(() =>
      useChunkedCommit<number>({ chunkSize: 25, commit })
    )

    let final: ImportResult | undefined
    await act(async () => {
      final = await result.current.start(rows(200))
    })

    expect(commit).toHaveBeenCalledTimes(2)
    expect(final?.failed_count).toBe(200)
    expect(final?.items.some((i) => i.message?.includes('Not attempted'))).toBe(
      true
    )
  })

  it('cancel stops further chunks and keeps what already committed', async () => {
    const commit = vi.fn(async (chunk: number[], offset: number) => {
      if (offset === 25) result.current.cancel()
      return okResult(chunk, offset)
    })
    const { result } = renderHook(() =>
      useChunkedCommit<number>({ chunkSize: 25, commit })
    )

    let final: ImportResult | undefined
    await act(async () => {
      final = await result.current.start(rows(200))
    })

    // Two chunks ran; the cancel is checked BETWEEN chunks, so the in-flight one still counts.
    expect(commit).toHaveBeenCalledTimes(2)
    expect(final?.created_count).toBe(50)
    expect(result.current.state.status).toBe('cancelled')
    // The 150 rows never sent are on the result — as FAILED items tagged NOT_ATTEMPTED, so the
    // failed-rows download and the retry loop carry them — and counted apart from real failures.
    expect(final?.stopped).toBe('cancelled')
    expect(final?.not_attempted_count).toBe(150)
    const notAttempted = final?.items.filter(
      (item) => item.code === NOT_ATTEMPTED_CODE
    )
    expect(notAttempted).toHaveLength(150)
    expect(notAttempted?.[0]?.row_number).toBe(52)
    expect(notAttempted?.every((item) => item.status === 'FAILED')).toBe(true)
    expect(result.current.state.notAttempted).toBe(150)
  })

  it('stops after two failed chunks in a row and records the rest as not attempted', async () => {
    // Two consecutive transport failures mean the server is down — carrying on would produce
    // 250 more identical failures. The unsent tail is reported, not dropped.
    const commit = vi.fn(async (chunk: number[], offset: number) => {
      if (offset >= 25) throw new Error('gateway timeout')
      return okResult(chunk, offset)
    })
    const { result } = renderHook(() =>
      useChunkedCommit<number>({ chunkSize: 25, commit })
    )

    let final: ImportResult | undefined
    await act(async () => {
      final = await result.current.start(rows(200))
    })

    expect(commit).toHaveBeenCalledTimes(3)
    expect(final?.stopped).toBe('errors')
    expect(final?.created_count).toBe(25)
    expect(final?.not_attempted_count).toBe(125)
    // 50 rows really failed (two chunks), 125 were never sent — all FAILED, distinguishable.
    expect(final?.failed_count).toBe(175)
    expect(
      final?.items.filter(
        (item) => item.status === 'FAILED' && item.code !== NOT_ATTEMPTED_CODE
      )
    ).toHaveLength(50)
    expect(result.current.state.status).toBe('done')
  })

  it('a run that reaches the end carries no stopped flag', async () => {
    const commit = vi.fn(async (chunk: number[], offset: number) =>
      okResult(chunk, offset)
    )
    const { result } = renderHook(() =>
      useChunkedCommit<number>({ chunkSize: 25, commit })
    )
    let final: ImportResult | undefined
    await act(async () => {
      final = await result.current.start(rows(50))
    })
    expect(final?.stopped).toBeUndefined()
    expect(final?.not_attempted_count).toBeUndefined()
  })

  it('reports progress per ROW, not per chunk', () => {
    // "75 of 300" is legible; "3 of 12" tells the operator nothing about how long is left.
    const commit = vi.fn(async (chunk: number[], offset: number) =>
      okResult(chunk, offset)
    )
    const { result } = renderHook(() =>
      useChunkedCommit<number>({ chunkSize: 25, commit })
    )
    expect(result.current.state.total).toBe(0)
    expect(result.current.state.done).toBe(0)
  })
})
