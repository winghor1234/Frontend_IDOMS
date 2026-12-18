import { useEffect } from 'react'
import { useSidebar } from '@/shared/components/ui/sidebar'

/** Design `R_*`: at 1100px and below the sidebar is the 64px icon rail. */
const RAIL_QUERY = '(max-width: 1100px)'

/**
 * Folds the sidebar to its icon rail when the window narrows past 1100px and opens it again
 * when it widens; in between the person can still open / fold it by hand. (Below 768px the
 * sidebar is a drawer anyway.)
 */
export function SidebarAutoRail() {
  const { setOpen } = useSidebar()
  useEffect(() => {
    const media = window.matchMedia(RAIL_QUERY)
    const apply = () => setOpen(!media.matches)
    if (media.matches) apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [setOpen])
  return null
}
