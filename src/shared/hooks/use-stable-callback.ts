import { useRef } from 'react'

/**
 * A callback whose identity never changes, but which always runs the latest closure.
 *
 * Every `usePrefetch*Page` hook used to `return () => {…}` directly, so it handed back a new
 * function on every render — and every list controller puts that function in a `useEffect`
 * dependency array:
 *
 *     const prefetchNext = usePrefetchOrdersPage({ ...queryParams, page: page + 1 }, hasNext)
 *     useEffect(() => {
 *       if (shouldPrefetchNextPage(pageSize)) prefetchNext()
 *     }, [prefetchNext, pageSize])
 *
 * A new identity every render means the effect runs every render, so `prefetchQuery` was
 * called every render. `staleTime: 30_000` normally absorbs that — a fresh cache entry makes
 * the call a no-op — but an ERRORED entry has `dataUpdatedAt === 0` and is therefore always
 * stale. Once the next-page prefetch starts failing, every render became a real HTTP request,
 * on exactly the screens that re-render most (search typing, a poll flipping `isFetching`,
 * hover state).
 *
 * Memoising the params at each call site would work too, but there are seventeen of these
 * hooks and every caller builds its argument inline; making the hook itself safe fixes all of
 * them and cannot be undone by the next call site that spreads a fresh object.
 *
 * The returned function is created once and closes over a ref, so it is safe in a dependency
 * array — and because the ref is reassigned on every render, calling it never runs stale
 * params. (React's `useEffectEvent` is the same idea; this is the portable spelling.)
 */
export function useStableCallback<Args extends unknown[], Result>(
  fn: (...args: Args) => Result
): (...args: Args) => Result {
  const latest = useRef(fn)
  latest.current = fn
  const stable = useRef((...args: Args): Result => latest.current(...args))
  return stable.current
}
