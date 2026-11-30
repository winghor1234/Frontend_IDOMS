/**
 * A promise semaphore, for capping how many export requests are in flight at once.
 *
 * The cap has to be GLOBAL across the export, not per entity. `useExportRows` runs every
 * entity as a concurrent query; if each of those paged four-wide on its own, one page load
 * would put dozens of requests on a single origin. A browser will queue most of them (HTTP/1.1
 * allows six per host) and the backend will feel all of them, which is how "export got faster"
 * turns into "everything else got slower while somebody exported".
 *
 * One shared limiter keeps the whole page inside a budget that is true regardless of how many
 * entities happen to be ticked.
 */

export interface Limiter {
  /** Runs `task` once a slot is free. Rejections propagate; the slot is released either way. */
  run<T>(task: () => Promise<T>): Promise<T>
  /** In-flight tasks. Exposed for tests, which need to assert the cap actually holds. */
  readonly active: number
}

export function createLimiter(max: number): Limiter {
  if (max < 1) throw new Error(`limiter needs at least one slot, got ${max}`)
  let active = 0
  const waiting: (() => void)[] = []

  const release = () => {
    active -= 1
    waiting.shift()?.()
  }

  return {
    get active() {
      return active
    },
    async run<T>(task: () => Promise<T>): Promise<T> {
      if (active >= max) {
        await new Promise<void>((resolve) => waiting.push(resolve))
      }
      active += 1
      try {
        return await task()
      } finally {
        release()
      }
    },
  }
}

/**
 * Six, matching a browser's per-origin connection budget on HTTP/1.1.
 *
 * Behind HTTP/2 (which the production edge terminates) more would multiplex fine, but the limit
 * is as much about not monopolising the API for everyone else on the org as it is about the
 * browser's own queueing.
 */
export const EXPORT_CONCURRENCY = 6

/** The one limiter every export request passes through. */
export const exportLimiter = createLimiter(EXPORT_CONCURRENCY)
