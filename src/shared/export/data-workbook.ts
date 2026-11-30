import { downloadBlob } from '@/core/utils/download'

import type { DataWorkbookSpec, WorkbookProgress } from './build-workbook'
import { buildWorkbookBuffer } from './build-workbook'
import { toNumberCell } from './number-cell'

/**
 * Getting the export workbook off the main thread and into the user's downloads folder.
 *
 * The bytes themselves are built by `build-workbook.ts`, which is deliberately DOM-free so the
 * worker can run it. Everything in this file is the part that cannot be: spawning the worker, and
 * handing the finished buffer to the browser as a download.
 */

const XLSX_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

export async function buildDataWorkbook(spec: DataWorkbookSpec): Promise<Blob> {
  return new Blob([await buildWorkbookBuffer(spec)], { type: XLSX_MIME })
}

/**
 * Builds off the main thread when it can, on it when it cannot.
 *
 * Measured at the target scale — 2 000 rows per entity, ~425 000 cells — exceljs takes ~1.2 s and
 * peaks around 700 MB. On the main thread that is a frozen tab for over a second and a memory
 * spike in the heap the whole app shares; in a worker it is neither, and the worker's heap is
 * released the moment it is terminated. It also keeps exceljs out of the main bundle graph
 * entirely rather than merely out of the initial chunk.
 *
 * The fallback is not defensive decoration: a Worker cannot be constructed under a strict CSP,
 * and refusing to export at all there would be a worse outcome than a slow export.
 */
export async function downloadDataWorkbook(
  spec: DataWorkbookSpec,
  onProgress?: (progress: WorkbookProgress) => void
): Promise<void> {
  let buffer: ArrayBuffer
  try {
    buffer = await buildInWorker(spec, onProgress)
  } catch (err) {
    // Said out loud. A silent fallback is indistinguishable from a working worker, so a worker
    // that never once ran would look exactly like this and nobody would find out — which is
    // precisely what happened the first time this shipped, via a stray barrel import.
    console.warn(
      '[export] worker unavailable, building on the main thread instead:',
      err
    )
    buffer = await buildWorkbookBuffer(spec, onProgress)
  }
  downloadBlob(spec.fileName, new Blob([buffer], { type: XLSX_MIME }))
}

/** Rejects if the worker cannot be created or fails, so the caller can fall back. */
function buildInWorker(
  spec: DataWorkbookSpec,
  onProgress?: (progress: WorkbookProgress) => void
): Promise<ArrayBuffer> {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const worker = new Worker(
      new URL('./workbook.worker.ts', import.meta.url),
      { type: 'module' }
    )
    const finish = (fn: () => void) => {
      worker.terminate()
      fn()
    }
    worker.onmessage = (event: MessageEvent<WorkerOut>) => {
      const msg = event.data
      if (msg.kind === 'progress') return onProgress?.(msg.progress)
      if (msg.kind === 'done') return finish(() => resolve(msg.buffer))
      finish(() => reject(new Error(msg.message)))
    }
    worker.onerror = (event) =>
      finish(() => reject(new Error(event.message || 'worker failed')))
    worker.postMessage({ spec } satisfies WorkerIn)
  })
}

export interface WorkerIn {
  spec: DataWorkbookSpec
}

export type WorkerOut =
  | { kind: 'progress'; progress: WorkbookProgress }
  | { kind: 'done'; buffer: ArrayBuffer }
  | { kind: 'error'; message: string }

export type {
  CellValue,
  DataSheet,
  DataWorkbookSpec,
  WorkbookProgress,
} from './build-workbook'
export { buildWorkbookBuffer } from './build-workbook'
export { toNumberCell }
