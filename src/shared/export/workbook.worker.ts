/// <reference lib="webworker" />

/**
 * Builds the export workbook off the main thread.
 *
 * The first worker in this app. Vite resolves `new Worker(new URL('./workbook.worker.ts',
 * import.meta.url), { type: 'module' })` at build time and emits it as its own chunk, which is
 * also how exceljs (~900 kB) leaves the main bundle graph altogether.
 *
 * It does no work of its own: `buildWorkbookBuffer` is the same function the main-thread fallback
 * and the round-trip test call, so there is exactly one implementation of what an export file
 * contains and no chance of the worker drifting from it.
 *
 * ⚠ Everything this file reaches must be DOM-free. It imports from `build-workbook` rather than
 * `data-workbook` for exactly that reason — `data-workbook` spawns workers and downloads blobs,
 * and importing it from here would drag `window` into a scope that has none. The failure is
 * silent: the worker throws on construction and every export quietly runs on the main thread.
 */

import type { WorkbookProgress } from './build-workbook'
import { buildWorkbookBuffer } from './build-workbook'

/** Structurally identical to `data-workbook`'s pair, restated so the worker imports nothing from it. */
type WorkerIn = { spec: Parameters<typeof buildWorkbookBuffer>[0] }
type WorkerOut =
  | { kind: 'progress'; progress: WorkbookProgress }
  | { kind: 'done'; buffer: ArrayBuffer }
  | { kind: 'error'; message: string }

const ctx = self as unknown as DedicatedWorkerGlobalScope

const post = (message: WorkerOut, transfer?: Transferable[]) =>
  transfer ? ctx.postMessage(message, transfer) : ctx.postMessage(message)

ctx.onmessage = async (event: MessageEvent<WorkerIn>) => {
  try {
    const buffer = await buildWorkbookBuffer(event.data.spec, (progress) =>
      post({ kind: 'progress', progress })
    )
    // Transferred, not cloned — the buffer is megabytes and the worker is about to be terminated,
    // so there is nothing here that still needs it.
    post({ kind: 'done', buffer }, [buffer])
  } catch (err) {
    post({
      kind: 'error',
      message: err instanceof Error ? err.message : 'workbook build failed',
    })
  }
}
