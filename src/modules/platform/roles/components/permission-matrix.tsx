import { Search } from 'lucide-react'
import { type ComponentProps, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { usePermissionsQuery } from '@/modules/platform/roles/api/queries'
import {
  type ActionTone,
  actionTone,
  DANGER_ZONE_CODES,
  MODULES,
  type PermissionTag,
  parsePermission,
} from '@/modules/platform/roles/lib/permission-catalog'
import { usePermissionLabels } from '@/modules/platform/roles/lib/permission-labels'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/shared/components/ui/accordion'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Input } from '@/shared/components/ui/input'
import { Progress } from '@/shared/components/ui/progress'

type BadgeVariant = ComponentProps<typeof Badge>['variant']

const TONE_BADGE: Record<ActionTone, BadgeVariant> = {
  neutral: 'muted',
  info: 'info',
  warn: 'warning',
  danger: 'destructive',
}

const TAG_BADGE: Record<Exclude<PermissionTag, 'danger'>, BadgeVariant> = {
  approval: 'info',
  legacy: 'outline',
}

type Row = { code: string; description: string | null; resourceKey: string }
type Section = { key: string; total: number; rows: Row[] }

type Props = {
  value: string[]
  onChange: (codes: string[]) => void
  disabled?: boolean
}

export function PermissionMatrix({ value, onChange, disabled }: Props) {
  const { t } = useTranslation()
  const { data: allPermissions = [], isLoading } = usePermissionsQuery()
  // Everything except the Owner-only danger zone is grantable — matches what Admin holds.
  const permissions = useMemo(
    () => allPermissions.filter((p) => !DANGER_ZONE_CODES.includes(p.code)),
    [allPermissions]
  )
  const { resolve, moduleLabel, moduleDesc, moduleIcon, tagLabel } =
    usePermissionLabels()

  const [query, setQuery] = useState('')
  const [openModules, setOpenModules] = useState<string[]>([])

  const selected = useMemo(() => new Set(value), [value])

  // Language-neutral grouping: one section per module (in catalog order), rows
  // ordered by resource so same-feature permissions cluster visually.
  const sections = useMemo<Section[]>(() => {
    const byModule = new Map<string, Row[]>()
    for (const p of permissions) {
      const { module, resourceKey } = parsePermission(p.code, p.description)
      const row: Row = { code: p.code, description: p.description, resourceKey }
      const arr = byModule.get(module)
      if (arr) arr.push(row)
      else byModule.set(module, [row])
    }
    const known = new Set(MODULES.map((m) => m.key))
    const orderedKeys = [
      ...MODULES.map((m) => m.key as string),
      ...[...byModule.keys()].filter((k) => !known.has(k as never)).sort(),
    ]
    const out: Section[] = []
    for (const key of orderedKeys) {
      const rows = byModule.get(key)
      if (!rows?.length) continue
      rows.sort((a, b) => a.resourceKey.localeCompare(b.resourceKey))
      out.push({ key, total: rows.length, rows })
    }
    return out
  }, [permissions])

  const allCodes = useMemo(() => permissions.map((p) => p.code), [permissions])
  const grantedCount = useMemo(
    () => allCodes.filter((c) => selected.has(c)).length,
    [allCodes, selected]
  )

  // Permissions grouped by their parsed action — drives the "grant by action" chips.
  const actionGroups = useMemo(() => {
    const m = new Map<string, string[]>()
    for (const p of permissions) {
      const { action } = parsePermission(p.code, p.description)
      const arr = m.get(action)
      if (arr) arr.push(p.code)
      else m.set(action, [p.code])
    }
    return m
  }, [permissions])

  // Bulk-action chips are limited to the primary CRUD-ish actions. Niche
  // single-permission actions (invite, revoke, pause, …) stay grantable in the
  // list — a bulk chip for a lone permission isn't worth the clutter.
  const orderedActions = useMemo(() => {
    const primary = [
      'read',
      'create',
      'edit',
      'delete',
      'manage',
      'receive',
      'approve',
      'restore',
      'export',
      'permanentDelete',
    ]
    return primary.filter((a) => actionGroups.has(a))
  }, [actionGroups])

  // "Read-only" preset → the neutral-tone (view/read) permissions only.
  const readonlyCodes = useMemo(
    () =>
      permissions
        .filter(
          (p) =>
            actionTone(parsePermission(p.code, p.description).action) ===
            'neutral'
        )
        .map((p) => p.code),
    [permissions]
  )

  // Filter is cheap (≤199 rows) so compute inline; depends on localized labels.
  const q = query.trim().toLowerCase()
  const visibleSections = sections
    .map((s) => {
      const ml = moduleLabel(s.key).toLowerCase()
      const rows = q
        ? s.rows.filter((r) => {
            const res = resolve(r.code, r.description)
            const hay =
              `${res.resourceLabel} ${res.actionLabel} ${r.code} ${r.description ?? ''} ${ml}`.toLowerCase()
            return hay.includes(q)
          })
        : s.rows
      return { ...s, rows }
    })
    .filter((s) => s.rows.length > 0)

  const setCodes = (codes: string[], on: boolean) => {
    if (disabled) return
    const next = new Set(selected)
    for (const c of codes) {
      if (on) next.add(c)
      else next.delete(c)
    }
    onChange([...next])
  }

  const toggle = (code: string) => setCodes([code], !selected.has(code))

  const actionLabel = (action: string) =>
    t(`roles.permissions.actions.${action}`, { defaultValue: action })

  const toggleAction = (action: string) => {
    const codes = actionGroups.get(action) ?? []
    const allOn = codes.length > 0 && codes.every((c) => selected.has(c))
    setCodes(codes, !allOn)
  }

  const allOpen = sections.length > 0 && openModules.length === sections.length
  const effectiveOpen = q ? visibleSections.map((s) => s.key) : openModules

  if (isLoading) {
    return (
      <p className="text-muted-foreground text-sm">
        {t('common.loading', { defaultValue: 'Loading…' })}
      </p>
    )
  }

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:max-w-xs sm:flex-1">
          <Search className="-translate-y-1/2 absolute top-1/2 left-2.5 size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('roles.permissions.ui.searchPlaceholder')}
            className="pl-8"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="mr-1 text-muted-foreground text-sm tabular-nums">
            {t('roles.permissions.ui.granted', {
              granted: grantedCount,
              total: allCodes.length,
            })}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() =>
              setOpenModules(allOpen ? [] : sections.map((s) => s.key))
            }
          >
            {allOpen
              ? t('roles.permissions.ui.collapseAll')
              : t('roles.permissions.ui.expandAll')}
          </Button>
        </div>
      </div>

      {/* Bulk select — presets + grant-by-action */}
      {!disabled && (
        <div className="surface flex flex-col gap-3 p-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-eyebrow">
              {t('roles.permissions.ui.presetsLabel')}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onChange(readonlyCodes)}
            >
              {t('roles.permissions.ui.presetReadonly')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onChange(allCodes)}
            >
              {t('roles.permissions.ui.presetFull')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={grantedCount === 0}
              onClick={() => onChange([])}
            >
              {t('roles.permissions.ui.clearAll')}
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-eyebrow">
              {t('roles.permissions.ui.grantByAction')}
            </span>
            {orderedActions.map((action) => {
              const codes = actionGroups.get(action) ?? []
              const on = codes.filter((c) => selected.has(c)).length
              const allOn = on === codes.length && codes.length > 0
              const someOn = on > 0 && !allOn
              return (
                <button
                  key={action}
                  type="button"
                  onClick={() => toggleAction(action)}
                  aria-pressed={allOn}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium text-xs transition-colors',
                    allOn
                      ? 'border-primary bg-primary text-primary-foreground'
                      : someOn
                        ? 'border-primary/40 bg-primary/10 text-foreground'
                        : 'border-border text-muted-foreground hover:bg-accent hover:text-foreground'
                  )}
                >
                  {actionLabel(action)}
                  <span className="tabular-nums opacity-70">
                    {on}/{codes.length}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Accordion of modules */}
      <div className="overflow-hidden rounded-xl border">
        {visibleSections.length === 0 ? (
          <p className="p-6 text-center text-muted-foreground text-sm">
            {t('roles.permissions.ui.noMatches')}
          </p>
        ) : (
          <Accordion
            type="multiple"
            value={effectiveOpen}
            onValueChange={setOpenModules}
          >
            {visibleSections.map((section) => {
              const Icon = moduleIcon(section.key)
              const granted = section.rows.filter((r) =>
                selected.has(r.code)
              ).length
              const moduleTotal = section.total
              const allOn = granted === moduleTotal && moduleTotal > 0
              const someOn = granted > 0 && !allOn
              const pct = moduleTotal ? (granted / moduleTotal) * 100 : 0
              return (
                <AccordionItem
                  key={section.key}
                  value={section.key}
                  className="px-2 sm:px-3"
                >
                  <div className="flex items-center gap-3">
                    <Checkbox
                      aria-label={t('roles.permissions.ui.grantAll')}
                      checked={allOn ? true : someOn ? 'indeterminate' : false}
                      disabled={disabled}
                      onClick={(e) => e.stopPropagation()}
                      onCheckedChange={(c) =>
                        setCodes(
                          section.rows.map((r) => r.code),
                          c === true
                        )
                      }
                    />
                    <AccordionTrigger className="flex-1 py-3 hover:no-underline">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="icon-tile size-9">
                          <Icon className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1 text-left">
                          <div className="font-medium text-sm">
                            {moduleLabel(section.key)}
                          </div>
                          <div className="truncate text-muted-foreground text-xs">
                            {moduleDesc(section.key)}
                          </div>
                        </div>
                        <Badge variant="secondary" className="tabular-nums">
                          {granted}/{moduleTotal}
                        </Badge>
                        <Progress
                          value={pct}
                          className="hidden h-1.5 w-16 sm:block"
                        />
                      </div>
                    </AccordionTrigger>
                  </div>
                  <AccordionContent className="pb-3">
                    <div className="space-y-0.5">
                      {section.rows.map((row) => (
                        <PermissionRow
                          key={row.code}
                          row={row}
                          checked={selected.has(row.code)}
                          disabled={disabled}
                          onToggle={() => toggle(row.code)}
                          resolve={resolve}
                          tagLabel={tagLabel}
                        />
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              )
            })}
          </Accordion>
        )}
      </div>
    </div>
  )
}

function PermissionRow({
  row,
  checked,
  disabled,
  onToggle,
  resolve,
  tagLabel,
}: {
  row: Row
  checked: boolean
  disabled?: boolean
  onToggle: () => void
  resolve: ReturnType<typeof usePermissionLabels>['resolve']
  tagLabel: ReturnType<typeof usePermissionLabels>['tagLabel']
}) {
  const res = resolve(row.code, row.description)
  const isDanger = res.tags.includes('danger')
  const id = `perm-${row.code}`
  return (
    <label
      htmlFor={id}
      className={cn(
        'grid cursor-pointer grid-cols-[auto_1fr] items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-accent/60 sm:grid-cols-[auto_1fr_auto]',
        isDanger && 'hover:bg-destructive/5',
        disabled && 'cursor-default'
      )}
    >
      <Checkbox
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onToggle}
      />
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <span className="font-medium text-sm">{res.resourceLabel}</span>
        <Badge variant={TONE_BADGE[res.actionTone]} size="sm">
          {res.actionLabel}
        </Badge>
        {res.tags
          .filter(
            (tg): tg is Exclude<PermissionTag, 'danger'> => tg !== 'danger'
          )
          .map((tg) => (
            <Badge key={tg} variant={TAG_BADGE[tg]} size="sm">
              {tagLabel(tg)}
            </Badge>
          ))}
      </div>
      <code className="hidden truncate text-muted-foreground text-xs sm:block">
        {row.code}
      </code>
    </label>
  )
}
