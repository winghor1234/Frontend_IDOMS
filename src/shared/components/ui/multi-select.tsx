import { CheckIcon, ChevronDownIcon, XIcon } from 'lucide-react'
import type React from 'react'
import { useMemo, useState } from 'react'
import { cn } from '@/core/utils/cn'
import { Button } from './button'
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from './command'
import { Popover, PopoverContent, PopoverTrigger } from './popover'

export type MultiSelectOption = {
  value: string
  label: string
  disabled?: boolean
}

export type MultiSelectProps = {
  values: string[]
  onValuesChange: (next: string[]) => void
  options: MultiSelectOption[]
  /** Shown in the closed trigger when nothing is selected */
  placeholder?: string
  /** Short hint inside the dropdown search field (avoid long copy; it shares the panel width) */
  searchPlaceholder?: string
  /**
   * Row shown while nothing is listed. Covers BOTH "your search matched nothing" and "there
   * was nothing to pick in the first place" — the second case used to render a blank panel
   * with no explanation, which is how an API error reaching this component as an empty option
   * list looked identical to a genuinely empty catalog.
   */
  emptyMessage?: string
  disabled?: boolean
  clearable?: boolean
  className?: string
  maxViewportHeight?: number
  renderOptionLabel?: (opt: MultiSelectOption) => React.ReactNode
  /**
   * Adds a select-all row above the options. The row flips between the two labels
   * depending on whether everything currently listed is already ticked.
   *
   * While a search is active it acts on the MATCHES only — "all Acme branches" is the
   * useful reading of the control once you have filtered — which is why the row also
   * shows the count it is about to affect.
   */
  selectAll?: { selectLabel: string; clearLabel: string }
  /** Target of the field label's `htmlFor` — without it the label is decorative. */
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
}

export function MultiSelect({
  values,
  onValuesChange,
  options,
  placeholder = 'Select...',
  searchPlaceholder = 'Search...',
  emptyMessage = 'No results',
  disabled = false,
  clearable = false,
  className,
  maxViewportHeight = 300,
  renderOptionLabel,
  selectAll,
  id,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
}: MultiSelectProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')

  const valuesSet = useMemo(() => new Set(values ?? []), [values])
  const filtered = useMemo(() => {
    if (!query) return options
    const q = query.toLowerCase()
    return options.filter((o) => o.label.toLowerCase().includes(q))
  }, [options, query])

  const labelByValue = useMemo(() => {
    const m = new Map<string, string>()
    for (const o of options) m.set(o.value, o.label)
    return m
  }, [options])

  const triggerSummary = useMemo(() => {
    if (values.length === 0) return null
    const labels = values.map((v) => labelByValue.get(v) ?? v)
    if (labels.length === 1) return labels[0]
    if (labels.length === 2) return `${labels[0]}, ${labels[1]}`
    return `${labels[0]}, ${labels[1]} +${labels.length - 2} more`
  }, [values, labelByValue])

  const toggle = (v: string) => {
    const next = new Set(valuesSet)
    if (next.has(v)) next.delete(v)
    else next.add(v)
    onValuesChange(Array.from(next))
  }

  // Scoped to what is on screen, and to what is actually pickable — a disabled option
  // must not be swept in by a bulk action it would refuse individually.
  const bulkTargets = useMemo(
    () => filtered.filter((o) => !o.disabled),
    [filtered]
  )
  const allBulkSelected =
    bulkTargets.length > 0 && bulkTargets.every((o) => valuesSet.has(o.value))

  const toggleAll = () => {
    const next = new Set(valuesSet)
    for (const o of bulkTargets) {
      if (allBulkSelected) next.delete(o.value)
      else next.add(o.value)
    }
    onValuesChange(Array.from(next))
  }

  const handleClear = () => onValuesChange([])

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (!next) setQuery('')
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          // biome-ignore lint/a11y/useSemanticElements: WAI-ARIA combobox + listbox for searchable multi-select
          role="combobox"
          id={id}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-describedby={ariaDescribedBy}
          aria-invalid={ariaInvalid}
          disabled={disabled}
          className={cn(
            'h-auto min-h-9 w-full justify-between gap-2 py-2 font-normal',
            values.length === 0 && 'text-muted-foreground',
            className
          )}
        >
          <span className="min-w-0 flex-1 truncate text-left">
            {triggerSummary ?? placeholder}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            {clearable && values.length > 0 && (
              // A real nested <button> inside the trigger's <button role="combobox">
              // is invalid HTML (React warns, and hydration breaks on it) — a span
              // acting as a button, same as InfiniteCombobox's clear control, avoids
              // the nesting while staying keyboard-operable.
              <span
                role="button"
                tabIndex={0}
                className="inline-flex cursor-pointer rounded-sm opacity-50 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                onMouseDown={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  handleClear()
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    e.stopPropagation()
                    handleClear()
                  }
                }}
                aria-label="Clear selection"
              >
                <XIcon className="h-4 w-4 shrink-0" />
              </span>
            )}
            <ChevronDownIcon className="h-4 w-4 shrink-0 opacity-50" />
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] max-w-[min(var(--radix-popover-trigger-width),calc(100vw-1.5rem))] p-0"
        align="start"
        side="bottom"
        sideOffset={6}
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={searchPlaceholder}
            value={query}
            onValueChange={setQuery}
          />
          <CommandList
            className="max-h-[var(--radix-popover-content-height)]"
            style={
              {
                '--radix-popover-content-height': `${maxViewportHeight}px`,
              } as React.CSSProperties
            }
          >
            {/* Ungated on purpose: with `shouldFilter={false}` cmdk mounts this only when zero
                items are on screen, so it already covers both empty cases. The old
                `&& query` guard suppressed the one that mattered — no options at all drew a
                blank panel instead of saying why. */}
            <CommandEmpty>{emptyMessage}</CommandEmpty>
            <div className="relative" style={{ minHeight: 4 }}>
              {selectAll && bulkTargets.length > 0 ? (
                <>
                  {/* An explicit `value` rather than the derived one, so an option
                      genuinely named "All branches" cannot collide with this row. */}
                  <CommandItem
                    value="__multi_select_all__"
                    onSelect={toggleAll}
                    className="gap-2 font-medium text-primary data-[selected=true]:text-primary"
                  >
                    <span className="min-w-0 flex-1 truncate">
                      {allBulkSelected
                        ? selectAll.clearLabel
                        : selectAll.selectLabel}
                    </span>
                    <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
                      {bulkTargets.length}
                    </span>
                  </CommandItem>
                  <div
                    role="presentation"
                    className="mx-1 my-1 h-px bg-border/70"
                  />
                </>
              ) : null}
              {filtered.map((opt) => {
                const isSelected = valuesSet.has(opt.value)
                return (
                  <CommandItem
                    key={opt.value}
                    disabled={opt.disabled}
                    onSelect={() => toggle(opt.value)}
                    className={cn(
                      isSelected &&
                        'bg-primary/10 font-medium text-foreground data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground'
                    )}
                  >
                    <div className="flex w-full min-w-0 items-center gap-2">
                      {renderOptionLabel ? (
                        renderOptionLabel(opt)
                      ) : (
                        <span className="min-w-0 flex-1 truncate">
                          {opt.label}
                        </span>
                      )}
                      {isSelected && (
                        <CheckIcon className="ml-auto size-4 shrink-0 text-primary" />
                      )}
                    </div>
                  </CommandItem>
                )
              })}
            </div>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
