import { Link } from '@tanstack/react-router'
import * as React from 'react'
import { useFormState } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import type { OrganizationFormValues } from '@/modules/platform/organizations/model/schema'
import {
  sectionHasError,
  sectionIsDirty,
} from '@/modules/platform/organizations/settings/section-fields'
import {
  SETTINGS_SECTIONS,
  type SettingsSectionId,
} from '@/modules/platform/organizations/settings/sections'
import type { useSettingsStatus } from '@/modules/platform/organizations/settings/settings-status'
import type { FormSectionAccent } from '@/shared/components/form/FormSectionCard'
import { SearchInput } from '@/shared/components/form/search-input'
import { Badge } from '@/shared/components/ui/badge'

// Mirrors FormSectionCard's ACCENT_TILE — kept local rather than exported from there since
// the rail's tile is a slightly different size (30px, per the design handoff) than the
// card header's own tile.
const ACCENT_TILE: Record<FormSectionAccent, string> = {
  brand: 'bg-primary/10 text-primary',
  amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  violet: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
  emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  sky: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
}

type StatusMap = ReturnType<typeof useSettingsStatus>

interface SettingsNavRailProps {
  active: SettingsSectionId
  status: StatusMap
}

function useRowState() {
  const { errors, dirtyFields } = useFormState<OrganizationFormValues>()
  return React.useMemo(() => {
    const map = new Map<
      SettingsSectionId,
      { hasError: boolean; isDirty: boolean }
    >()
    for (const section of SETTINGS_SECTIONS) {
      map.set(section.id, {
        hasError: sectionHasError(section.id, errors),
        isDirty: sectionIsDirty(section.id, dirtyFields),
      })
    }
    return map
  }, [errors, dirtyFields])
}

function Dot({ hasError, isDirty }: { hasError: boolean; isDirty: boolean }) {
  if (!hasError && !isDirty) return null
  return (
    <span
      aria-hidden
      className={cn(
        'size-1.5 shrink-0 rounded-full',
        hasError ? 'bg-destructive' : 'bg-primary'
      )}
    />
  )
}

function matchesFilter(
  query: string,
  label: string,
  caption: string,
  keywords: string,
  id: string
): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return (
    label.toLowerCase().includes(q) ||
    caption.toLowerCase().includes(q) ||
    keywords.toLowerCase().includes(q) ||
    id.toLowerCase().includes(q)
  )
}

/**
 * Sticky vertical tab rail for lg+. A persistent list beats hidden tabs on a page an
 * operator configures once and then rarely opens — they see every section at once and
 * where they are, per the design handoff.
 *
 * Rows are `Link`s, not buttons: each section is a real URL (`/platform/settings/$section`),
 * so it can be bookmarked, deep-linked, and opened in a new tab — matching the pattern
 * `LanguagesPage` used to require a whole separate route for.
 */
export function SettingsNavRail({ active, status }: SettingsNavRailProps) {
  const { t } = useTranslation()
  const rowState = useRowState()
  const [filter, setFilter] = React.useState('')

  const entries = SETTINGS_SECTIONS.map((section) => {
    const label = t(section.labelKey)
    const caption = t(section.captionKey)
    const keywords = t(section.keywordsKey, { defaultValue: '' })
    const visible =
      section.id === active ||
      matchesFilter(filter, label, caption, keywords, section.id)
    return { section, label, caption, visible }
  })

  const anyVisible = entries.some((e) => e.visible)

  return (
    <div className="flex w-full flex-col gap-2 lg:w-[264px] lg:shrink-0">
      <div className="hidden lg:block">
        <SearchInput
          value={filter}
          onChange={setFilter}
          placeholder={t('organization.settings.filterPlaceholder')}
        />
      </div>

      <nav
        aria-label={t('organization.settings.pageTitle')}
        className="hidden rounded-2xl border border-border bg-card p-2 shadow-sm lg:sticky lg:top-6 lg:block"
      >
        <ul className="flex flex-col gap-0.5">
          {!anyVisible ? (
            <li className="px-3 py-2 text-sm text-muted-foreground">
              {t('organization.settings.filterEmpty')}
            </li>
          ) : null}
          {entries.map(({ section, label, caption, visible }) => {
            if (!visible) return null
            const isActive = section.id === active
            const row = rowState.get(section.id)
            const statusText = status[section.id]
            return (
              <React.Fragment key={section.id}>
                {section.dividerBefore ? (
                  <li aria-hidden className="my-1.5 mx-1 h-px bg-border" />
                ) : null}
                <li>
                  <Link
                    to="/platform/settings/$section"
                    params={{ section: section.id }}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors',
                      isActive ? 'bg-primary/[0.08]' : 'hover:bg-muted/50'
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-[30px] shrink-0 items-center justify-center rounded-lg [&_svg]:size-4',
                        ACCENT_TILE[section.accent]
                      )}
                      aria-hidden
                    >
                      <section.icon />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate font-semibold text-[13.5px] text-foreground">
                          {label}
                        </span>
                        {row ? (
                          <Dot hasError={row.hasError} isDirty={row.isDirty} />
                        ) : null}
                      </span>
                      <span className="block truncate text-[11.5px] text-muted-foreground">
                        {caption}
                      </span>
                    </span>
                    {statusText ? (
                      <Badge
                        variant="muted"
                        size="sm"
                        className="shrink-0 font-normal"
                      >
                        {statusText}
                      </Badge>
                    ) : null}
                  </Link>
                </li>
              </React.Fragment>
            )
          })}
        </ul>
      </nav>

      <SettingsNavChips active={active} />
    </div>
  )
}

/**
 * Horizontal, swipeable chip nav for screens below lg where a 264px rail would steal too
 * much width. Deliberately excludes the filter box and status badges — a phone-width
 * settings page navigates by flicking through a few short labels, not by searching them.
 */
function SettingsNavChips({ active }: { active: SettingsSectionId }) {
  const { t } = useTranslation()
  return (
    <nav
      aria-label={t('organization.settings.pageTitle')}
      className="-mx-1 overflow-x-auto px-1 pb-1 lg:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <ul className="flex w-max gap-1.5">
        {SETTINGS_SECTIONS.map((section) => {
          const isActive = section.id === active
          return (
            <li key={section.id}>
              <Link
                to="/platform/settings/$section"
                params={{ section: section.id }}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors',
                  isActive
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                )}
              >
                <section.icon className="size-4" />
                {t(section.labelKey)}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
