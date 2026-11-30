import * as React from 'react'

const noopSubscribe = () => () => {}

/**
 * Reads a CSS media query as React state.
 *
 * `useSyncExternalStore` rather than `useState` + `useEffect` on purpose: a Radix
 * dialog/sheet that is only *visually* hidden (`lg:hidden`) still locks body scroll and
 * sets `pointer-events: none`, so a one-render-late `false` is not a cosmetic flash —
 * it freezes the page. The value has to be right on the very first render.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', onChange)
      return () => mql.removeEventListener('change', onChange)
    },
    [query]
  )

  return React.useSyncExternalStore(
    typeof window === 'undefined' ? noopSubscribe : subscribe,
    () => window.matchMedia(query).matches,
    () => false
  )
}

/** Tailwind's `lg` breakpoint — the width where split-pane layouts turn on. */
export function useIsDesktop(): boolean {
  return useMediaQuery('(min-width: 1024px)')
}
