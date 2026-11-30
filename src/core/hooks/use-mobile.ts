import * as React from 'react'

/** The app-wide phone/desktop switch: below this, list tables become card lists. */
export const MOBILE_BREAKPOINT = 768

/**
 * `true` below `breakpoint` (viewport width in px, default {@link MOBILE_BREAKPOINT}).
 *
 * A wide table can pass a larger value — a ten-column grouped list has no honest rendering
 * in the 768–1023px band beside an open sidebar, so it opts into cards up to `lg` — while
 * every other caller keeps the single app-wide switch.
 */
export function useIsMobile(breakpoint: number = MOBILE_BREAKPOINT) {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${breakpoint - 1}px)`)
    const onChange = () => {
      setIsMobile(window.innerWidth < breakpoint)
    }
    mql.addEventListener('change', onChange)
    setIsMobile(window.innerWidth < breakpoint)
    return () => mql.removeEventListener('change', onChange)
  }, [breakpoint])

  return !!isMobile
}
