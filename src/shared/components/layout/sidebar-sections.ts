import * as React from 'react'
import { navGroups } from '@/app/config/sidebar-config'
import { authStore } from '@/core/auth/auth-store'
import { hasDuty, personaOf } from '@/modules/common/model/persona'

export interface NavLeaf {
  /** Route to link to; also the React key. */
  path: string
  /** i18n key for the label. */
  label: string
  icon?: string
  matchExact?: boolean
  excludePaths?: readonly string[]
}

export interface NavSection {
  /** Stable id — persisted open/closed state is keyed on this. */
  id: string
  /** i18n key for the section header. */
  label: string
  icon?: string
  defaultOpen: boolean
  /** Render the links without a collapsible header (the prototype's flat main menu). */
  flat: boolean
  items: NavLeaf[]
}

/**
 * The sidebar tree the signed-in user may actually reach, grouped into collapsible sections.
 *
 * Permission filtering happens here, once, instead of inside a per-row hook — that keeps a
 * row's visibility and its section's visibility decided by the same pass, so a section can
 * never render with every one of its links filtered away.
 */
export function useNavSections(): NavSection[] {
  const permissions = authStore((s) => s.permissions)

  return React.useMemo(() => {
    const persona = personaOf((code) => permissions.includes(code))
    return navGroups
      .map<NavSection>((group) => ({
        id: group.id,
        label: group.label,
        icon: group.icon,
        defaultOpen: group.defaultOpen ?? true,
        flat: group.flat ?? false,
        items: group.items
          .filter(
            (item) =>
              (item.permission == null ||
                permissions.includes(item.permission)) &&
              hasDuty(item.personas, persona)
          )
          .map<NavLeaf>(({ path, label, icon, matchExact, excludePaths }) => ({
            path,
            label,
            icon,
            matchExact,
            excludePaths,
          })),
      }))
      .filter((section) => section.items.length > 0)
  }, [permissions])
}

const STORAGE_KEY = 'nafri.sidebar.sections.v1'

function readStored(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

/**
 * Per-section open/closed state, remembered across reloads.
 *
 * Only sections the user has explicitly toggled are stored, so changing a
 * section's `defaultOpen` in config still takes effect for everyone who has
 * never touched that section.
 */
export function useSectionState() {
  const [overrides, setOverrides] = React.useState<Record<string, boolean>>(
    () => (typeof window === 'undefined' ? {} : readStored())
  )

  const toggle = React.useCallback((id: string, open: boolean) => {
    setOverrides((prev) => {
      const next = { ...prev, [id]: open }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Private-mode / quota failures must not break navigation.
      }
      return next
    })
  }, [])

  return { overrides, toggle }
}

/**
 * Case-insensitive substring match.
 *
 * Deliberately does NOT strip combining marks: Lao writes its vowels and tone
 * marks as combining characters, so an NFD-and-strip normalisation would mangle
 * every Lao label into an unmatchable consonant skeleton.
 */
export function matchesQuery(label: string, query: string): boolean {
  return label.toLowerCase().includes(query)
}
