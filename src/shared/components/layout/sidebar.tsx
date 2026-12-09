import { Link, useRouterState } from '@tanstack/react-router'
import { ChevronRight, Search, X } from 'lucide-react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { ROUTES } from '@/core/constants/routes'
import { cn } from '@/core/utils/cn'
import { BrandMark } from '@/shared/components/brand/brand-mark'
import { resolveNavIcon } from '@/shared/components/layout/sidebar-icons'
import {
  matchesQuery,
  type NavSection,
  useNavSections,
  useSectionState,
} from '@/shared/components/layout/sidebar-sections'
import { SidebarUserFooter } from '@/shared/components/layout/sidebar-user-footer'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/shared/components/ui/collapsible'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/shared/components/ui/sidebar'

function normalizePath(p: string) {
  const t = p.replace(/\/$/, '')
  return t === '' ? '/' : t
}

function pathIsActive(
  pathname: string,
  itemPath: string,
  matchExact?: boolean,
  excludePaths?: readonly string[]
) {
  const p = normalizePath(pathname)
  const i = normalizePath(itemPath)
  if (matchExact) return p === i
  if (p === i) return true
  if (i === '/' || !p.startsWith(`${i}/`)) return false
  // A sub-tree another row owns does not count as this one.
  return !excludePaths?.some((x) => {
    const e = normalizePath(x)
    return p === e || p.startsWith(`${e}/`)
  })
}

/**
 * A left accent bar on the active row. `data-[active=true]` already tints the
 * background, but with 30-plus rows a tint alone is easy to lose while
 * scanning — the bar gives the eye a hard edge to land on. Hidden in icon mode,
 * where the button is a 32px square and a bar would crowd the glyph.
 */
// Matches the prototype's active menu item: tinted fill + accent text + semibold, no side bar.
const ACTIVE_ACCENT = cn(
  'font-medium text-muted-foreground',
  'data-[active=true]:font-semibold data-[active=true]:text-sidebar-accent-foreground'
)

/** Off to match the prototype's plain menu; flip on if the admin menu grows. */
const SHOW_NAV_FILTER = false as boolean

function NavLink({
  path,
  label,
  icon,
  matchExact,
  excludePaths,
  pathname,
}: {
  path: string
  label: string
  icon?: string
  matchExact?: boolean
  excludePaths?: readonly string[]
  pathname: string
}) {
  const { t } = useTranslation()
  const Icon = resolveNavIcon(icon)
  const text = t(label, { defaultValue: label })

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={pathIsActive(pathname, path, matchExact, excludePaths)}
        tooltip={text}
        className={ACTIVE_ACCENT}
      >
        {/* Active state comes from `pathIsActive` above; TanStack's own check would compare the
            link's BUILT search (which now restores a list's `?page=` from a child page — see
            `shared/table/list-return-search.ts`) and drop `aria-current` on those pages. */}
        <Link to={path} activeOptions={{ includeSearch: false }}>
          <Icon />
          <span>{text}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

function NavSectionGroup({
  section,
  items,
  pathname,
  open,
  onOpenChange,
  collapsed,
}: {
  section: NavSection
  items: NavSection['items']
  pathname: string
  open: boolean
  onOpenChange: (open: boolean) => void
  collapsed: boolean
}) {
  const { t } = useTranslation()
  const SectionIcon = resolveNavIcon(section.icon)
  const label = t(section.label, { defaultValue: section.label })

  // Icon mode has no room for a header, so the section header used to render as
  // clipped text ("OV…", "OP…"). There, sections become a separator rule and the
  // links are always shown — a collapsed section would otherwise be unreachable
  // with no visible way to expand it.
  if (collapsed || section.flat) {
    return (
      <SidebarGroup className="py-1">
        <SidebarGroupContent>
          <SidebarMenu>
            {items.map((item) => (
              <NavLink key={item.path} pathname={pathname} {...item} />
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    )
  }

  return (
    <Collapsible
      open={open}
      onOpenChange={onOpenChange}
      className="group/section"
    >
      <SidebarGroup className="py-1">
        <CollapsibleTrigger
          className={cn(
            'flex h-7 w-full shrink-0 items-center gap-1.5 rounded-md px-2',
            // Redesign: 12px semibold muted, no uppercase / letter-spacing (they break Lao).
            'font-semibold text-muted-foreground text-xs',
            'outline-hidden ring-sidebar-ring transition-colors hover:text-sidebar-foreground focus-visible:ring-2'
          )}
        >
          {section.icon ? <SectionIcon className="size-3.5 shrink-0" /> : null}
          <span className="truncate">{label}</span>
          <ChevronRight className="ml-auto size-3.5 shrink-0 transition-transform duration-200 group-data-[state=open]/section:rotate-90" />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarGroupContent className="pt-1">
            <SidebarMenu>
              {items.map((item) => (
                <NavLink key={item.path} pathname={pathname} {...item} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </CollapsibleContent>
      </SidebarGroup>
    </Collapsible>
  )
}

/**
 * Toggles top/bottom fades so a cut-off nav list never looks like it ends.
 *
 * Both boxes are observed: the scroller for viewport changes, and the inner
 * content for height changes (a section folding, the filter narrowing the list,
 * a longer translation wrapping). Observing the content is what keeps this
 * correct without the caller having to enumerate every state that moves it.
 */
function useScrollShadows() {
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const contentRef = React.useRef<HTMLDivElement>(null)
  const [edges, setEdges] = React.useState({ top: false, bottom: false })

  React.useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const measure = () => {
      setEdges({
        top: el.scrollTop > 4,
        bottom: el.scrollTop + el.clientHeight < el.scrollHeight - 4,
      })
    }
    measure()
    el.addEventListener('scroll', measure, { passive: true })
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    if (contentRef.current) observer.observe(contentRef.current)
    return () => {
      el.removeEventListener('scroll', measure)
      observer.disconnect()
    }
  }, [])

  return { scrollRef, contentRef, edges }
}

export function AppSidebar() {
  const { t } = useTranslation()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { state, isMobile } = useSidebar()
  const collapsed = state === 'collapsed' && !isMobile
  const sections = useNavSections()
  const { overrides, toggle } = useSectionState()
  const [query, setQuery] = React.useState('')
  const inputRef = React.useRef<HTMLInputElement>(null)
  const { scrollRef, contentRef, edges } = useScrollShadows()

  const trimmed = query.trim().toLowerCase()
  const filtering = trimmed.length > 0

  // ⌘K now opens the global search palette (`shared/search/use-palette-hotkey.ts`), which
  // strictly supersedes this in-place filter — same `useNavSections()` + `matchesQuery()`
  // source, plus records and actions, reachable from any page. The filter input itself
  // stays: narrowing a long sidebar while browsing is still useful on its own.

  const visible = React.useMemo(() => {
    if (!filtering) return sections.map((s) => ({ section: s, items: s.items }))
    return sections
      .map((section) => ({
        section,
        items: section.items.filter((item) =>
          matchesQuery(t(item.label, { defaultValue: item.label }), trimmed)
        ),
      }))
      .filter((entry) => entry.items.length > 0)
  }, [sections, filtering, trimmed, t])

  const isSectionOpen = (section: NavSection) => {
    // While filtering, every surviving section opens — a match hidden inside a
    // folded section would read as "no results".
    if (filtering) return true
    if (section.id in overrides) return overrides[section.id]
    // A section owning the current route opens regardless of its default, so
    // the active page is never hidden after a reload.
    const hasActive = section.items.some((item) =>
      pathIsActive(pathname, item.path, item.matchExact, item.excludePaths)
    )
    return hasActive || section.defaultOpen
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="gap-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size={collapsed ? 'default' : 'lg'}
              asChild
              tooltip={collapsed ? t('sidebar.brand') : undefined}
            >
              <Link to={ROUTES.DASHBOARD}>
                <BrandMark className={collapsed ? 'size-5' : 'size-8'} />
                <span className="grid min-w-0 leading-tight">
                  <span className="truncate font-bold">{t('sidebar.brand')}</span>
                  <span className="truncate text-muted-foreground text-xs">
                    {t('sidebar.brandSub')}
                  </span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        {/* The prototype menu is short and has no filter box; kept wired for later. */}
        {collapsed || !SHOW_NAV_FILTER ? null : (
          <div className="relative">
            <Search className="pointer-events-none absolute top-2 left-2 size-4 text-muted-foreground" />
            <input
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setQuery('')
              }}
              type="search"
              aria-label={t('sidebar.filterPlaceholder')}
              placeholder={t('sidebar.filterPlaceholder')}
              className={cn(
                'h-8 w-full rounded-md border border-sidebar-border bg-sidebar-accent/40 pr-8 pl-8 text-sm',
                'placeholder:text-muted-foreground focus-visible:border-sidebar-ring focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring/40',
                '[&::-webkit-search-cancel-button]:appearance-none'
              )}
            />
            {filtering ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  inputRef.current?.focus()
                }}
                aria-label={t('sidebar.clearFilter')}
                className="absolute top-2 right-2 text-muted-foreground hover:text-sidebar-foreground"
              >
                <X className="size-4" />
              </button>
            ) : null}
          </div>
        )}
      </SidebarHeader>

      <div className="relative flex min-h-0 flex-1 flex-col">
        <SidebarContent ref={scrollRef} className="gap-0">
          <div ref={contentRef}>
            {visible.map((entry, index) => (
              <React.Fragment key={entry.section.id}>
                {collapsed && index > 0 ? (
                  // Not <SidebarSeparator>: its `w-auto` loses to the Radix
                  // primitive's `data-[orientation=horizontal]:w-full`, which
                  // tailwind-merge can't dedupe across a variant prefix — the
                  // rule then renders 8px wider than the 48px rail. A short
                  // centred hairline suits the icon rail better anyway.
                  <div
                    aria-hidden
                    className="mx-auto my-1.5 h-px w-5 rounded-full bg-sidebar-border"
                  />
                ) : null}
                <NavSectionGroup
                  section={entry.section}
                  items={entry.items}
                  pathname={pathname}
                  collapsed={collapsed}
                  open={isSectionOpen(entry.section)}
                  onOpenChange={(open) => toggle(entry.section.id, open)}
                />
              </React.Fragment>
            ))}
            {filtering && visible.length === 0 ? (
              <p className="px-4 py-6 text-center text-muted-foreground text-sm">
                {t('sidebar.noResults', { query: query.trim() })}
              </p>
            ) : null}
          </div>
        </SidebarContent>
        <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-x-0 top-0 h-4 bg-gradient-to-b from-sidebar to-transparent transition-opacity',
            edges.top ? 'opacity-100' : 'opacity-0'
          )}
        />
        <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-sidebar to-transparent transition-opacity',
            edges.bottom ? 'opacity-100' : 'opacity-0'
          )}
        />
      </div>

      <SidebarFooter className="border-sidebar-border border-t">
        <SidebarUserFooter />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
