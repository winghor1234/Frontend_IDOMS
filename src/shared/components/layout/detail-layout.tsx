import { Link } from '@tanstack/react-router'
import { ArrowLeftIcon, ChevronRightIcon } from 'lucide-react'
import type React from 'react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useMediaQuery } from '@/core/hooks/use-media-query'
import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/shared/components/ui/tabs'
import { useScrollSpy } from '@/shared/hooks/use-scroll-spy'

export type DetailCrumb = {
  label: React.ReactNode
  to?: string
}

export type DetailSection = {
  id: string
  label: React.ReactNode
  icon?: React.ReactNode
  content: React.ReactNode
  /**
   * Which column a wide viewport renders this section in. Default `'main'`. Purely a desktop
   * placement hint — the nav always lists every section in array order, and below the `xl`
   * split (or whenever no section asks for `'aside'`) every section reads as one column in
   * array order, unchanged from before this existed.
   */
  column?: 'main' | 'aside'
  /**
   * Leaves this section out of the side nav (and the mobile jump strip, which reads the same
   * array) while it still renders in its column at its array position. For a footer-ish card —
   * metadata, nothing anyone jumps to — that would otherwise cost the nav a row for a fact no
   * one navigates to.
   */
  navHidden?: boolean
}

type DetailLayoutBaseProps = {
  /** Breadcrumb trail. The last item is rendered as text. */
  crumbs?: DetailCrumb[]
  /** Back link target. Defaults to `crumbs[crumbs.length - 2]?.to`. */
  backHref?: string
  /** Title shown in the header strip. */
  title: React.ReactNode
  /** Optional subtitle / id / code shown below the title. */
  subtitle?: React.ReactNode
  /** Status badge slot. */
  status?: React.ReactNode
  /** Primary CTAs (Edit, Soft-delete, More menu). */
  actions?: React.ReactNode
  /** Hero card area — image + key facts. */
  hero?: React.ReactNode
  /**
   * Visually hides the header `<h1>` (kept for a11y/structure) when `hero` already
   * shows the title prominently, so the identity isn't rendered twice.
   */
  titleSrOnly?: boolean
  className?: string
}

type DetailLayoutSectionedProps = DetailLayoutBaseProps & {
  /** When provided, the body renders sections with an optional sticky side nav. */
  sections: DetailSection[]
  /** Default true — shows a sticky in-page side nav above `md` breakpoint. */
  withSideNav?: boolean
  /** Tab-mode override. */
  tabbed?: false
  children?: never
}

type DetailLayoutTabbedProps = DetailLayoutBaseProps & {
  sections: DetailSection[]
  tabbed: true
  defaultTab?: string
  /**
   * Controlled active tab — pass together with `onTabChange` (typically backed by a `?tab=`
   * search param) to drive selection from the URL. Omit both to keep the uncontrolled
   * `defaultTab` behavior.
   */
  tab?: string
  onTabChange?: (id: string) => void
  children?: never
}

type DetailLayoutChildrenProps = DetailLayoutBaseProps & {
  sections?: undefined
  tabbed?: false
  children: React.ReactNode
}

export type DetailLayoutProps =
  | DetailLayoutSectionedProps
  | DetailLayoutTabbedProps
  | DetailLayoutChildrenProps

export function DetailLayout(props: DetailLayoutProps) {
  const {
    crumbs,
    title,
    subtitle,
    status,
    actions,
    hero,
    titleSrOnly,
    className,
  } = props
  const resolvedBackHref =
    'backHref' in props && props.backHref
      ? props.backHref
      : crumbs && crumbs.length >= 2
        ? crumbs[crumbs.length - 2]?.to
        : undefined

  return (
    <div className={cn('flex flex-col gap-6', className)}>
      <DetailHeader
        crumbs={crumbs}
        backHref={resolvedBackHref}
        title={title}
        subtitle={subtitle}
        status={status}
        actions={actions}
        titleSrOnly={titleSrOnly}
      />

      {hero ? <div>{hero}</div> : null}

      {'children' in props && props.children ? (
        <div>{props.children}</div>
      ) : null}

      {props.sections && props.tabbed ? (
        <DetailTabsBody
          sections={props.sections}
          defaultTab={props.defaultTab}
          tab={props.tab}
          onTabChange={props.onTabChange}
        />
      ) : null}

      {props.sections && !props.tabbed ? (
        <DetailSectionedBody
          sections={props.sections}
          withSideNav={
            (props as DetailLayoutSectionedProps).withSideNav ?? true
          }
        />
      ) : null}
    </div>
  )
}

function DetailHeader({
  crumbs,
  backHref,
  title,
  subtitle,
  status,
  actions,
  titleSrOnly,
}: Omit<DetailLayoutBaseProps, 'hero' | 'className'> & { backHref?: string }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-3">
      {crumbs && crumbs.length > 0 ? (
        <nav className="flex min-w-0 items-center space-x-1 text-muted-foreground text-sm">
          {crumbs.map((c, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: breadcrumbs are stable per render
              key={i}
              className="flex min-w-0 items-center"
            >
              {i > 0 ? (
                <ChevronRightIcon className="mx-1 size-3 shrink-0" />
              ) : null}
              {c.to && i < crumbs.length - 1 ? (
                <Link
                  to={c.to}
                  className="truncate transition-colors hover:text-foreground"
                >
                  {c.label}
                </Link>
              ) : (
                <span className="truncate text-foreground">{c.label}</span>
              )}
            </span>
          ))}
        </nav>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          {backHref ? (
            <Button asChild variant="ghost" size="icon" className="mt-1">
              <Link to={backHref} aria-label={t('common.back')}>
                <ArrowLeftIcon className="size-4" />
              </Link>
            </Button>
          ) : null}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1
                className={cn(
                  'truncate font-semibold text-2xl',
                  titleSrOnly && 'sr-only'
                )}
              >
                {title}
              </h1>
              {status ? <div className="shrink-0">{status}</div> : null}
            </div>
            {subtitle ? (
              <p className="mt-1 text-muted-foreground text-sm">{subtitle}</p>
            ) : null}
          </div>
        </div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {actions}
          </div>
        ) : null}
      </div>
    </div>
  )
}

function DetailSectionedBody({
  sections,
  withSideNav,
}: {
  sections: DetailSection[]
  withSideNav: boolean
}) {
  // Only nav-visible sections are worth spying on: watching a `navHidden` one too would let the
  // scroll position blank out the nav's own highlight once the reader passes the last section
  // it actually lists, instead of leaving that last item highlighted (which is what "current
  // section" should mean once there is nothing further to jump to).
  const sectionIds = sections
    .filter((s) => !s.navHidden)
    .map((s) => `detail-section-${s.id}`)
  const { activeId: activeSectionId, notifyClick } = useScrollSpy(
    sectionIds,
    withSideNav
  )
  const activeId = activeSectionId
    ? activeSectionId.replace(/^detail-section-/, '')
    : null

  // Tailwind's `xl` (1280px) — where there is room for nav + main + a ~22rem aside rail. Below
  // it, or on a page that names no `'aside'` section at all, every section reads as one column
  // in array order: exactly what every other detail page already does, unchanged by this.
  const hasAsideColumn = sections.some((s) => s.column === 'aside')
  const wideEnoughForAside = useMediaQuery('(min-width: 1280px)')
  const splitColumns = hasAsideColumn && wideEnoughForAside

  const handleNavClick = (id: string) => {
    notifyClick(`detail-section-${id}`)
    if (typeof document === 'undefined') return
    document
      .getElementById(`detail-section-${id}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  if (!withSideNav) {
    return (
      <div className="flex flex-col gap-6">
        {sections.map((s) => (
          <DetailSectionAnchor key={s.id} section={s} />
        ))}
      </div>
    )
  }

  const nav = (
    <nav className="hidden md:block">
      <ul className="sticky top-20 flex flex-col gap-1">
        {sections
          .filter((s) => !s.navHidden)
          .map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => handleNavClick(s.id)}
                aria-current={activeId === s.id ? 'true' : undefined}
                className={cn(
                  'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors',
                  activeId === s.id
                    ? 'bg-muted font-medium text-foreground'
                    : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                )}
              >
                {s.icon ? (
                  <span className="shrink-0 [&_svg]:size-4">{s.icon}</span>
                ) : null}
                <span className="truncate">{s.label}</span>
              </button>
            </li>
          ))}
      </ul>
    </nav>
  )

  if (splitColumns) {
    const mainSections = sections.filter((s) => s.column !== 'aside')
    const asideSections = sections.filter((s) => s.column === 'aside')
    return (
      <div className="grid grid-cols-[200px_minmax(0,1fr)_22rem] gap-6">
        {nav}
        <div className="flex flex-col gap-6">
          {mainSections.map((s) => (
            <DetailSectionAnchor key={s.id} section={s} />
          ))}
        </div>
        <div className="flex flex-col gap-6">
          {asideSections.map((s) => (
            <DetailSectionAnchor key={s.id} section={s} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-[200px_minmax(0,1fr)]">
      {nav}
      <div className="flex flex-col gap-6">
        {sections.map((s) => (
          <DetailSectionAnchor key={s.id} section={s} />
        ))}
      </div>
    </div>
  )
}

function DetailSectionAnchor({ section }: { section: DetailSection }) {
  return (
    <section
      id={`detail-section-${section.id}`}
      aria-label={typeof section.label === 'string' ? section.label : undefined}
      className="scroll-mt-24"
    >
      {section.content}
    </section>
  )
}

function DetailTabsBody({
  sections,
  defaultTab,
  tab,
  onTabChange,
}: {
  sections: DetailSection[]
  defaultTab?: string
  tab?: string
  onTabChange?: (id: string) => void
}) {
  const initial = useMemo(
    () => defaultTab ?? sections[0]?.id ?? '',
    [defaultTab, sections]
  )
  if (!initial) return null
  const tabsProps =
    tab !== undefined && onTabChange
      ? { value: tab, onValueChange: onTabChange }
      : { defaultValue: initial }
  return (
    <Tabs {...tabsProps} className="w-full">
      <TabsList className="mb-4 flex flex-wrap">
        {sections.map((s) => (
          <TabsTrigger key={s.id} value={s.id} className="gap-2">
            {s.icon ? <span className="[&_svg]:size-4">{s.icon}</span> : null}
            {s.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {sections.map((s) => (
        <TabsContent key={s.id} value={s.id}>
          {s.content}
        </TabsContent>
      ))}
    </Tabs>
  )
}
