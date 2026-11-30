import { ChevronsUpDown } from 'lucide-react'
import * as React from 'react'

import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/shared/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/components/ui/popover'

type ImageSelectOption = {
  value: string
  label: string
  /** Artwork for the tile. `null` renders a label-only tile — never a broken image. */
  imageUrl: string | null
  /** Extra words folded into the search string, e.g. synonyms the label doesn't contain. */
  keywords?: string
  /** Greyed out but still visible — for a choice unavailable for a reason worth SEEING. */
  disabled?: boolean
}

type ImageSelectGroup = {
  id: string
  /** Section heading. Omit for a single ungrouped run of tiles. */
  heading?: string
  options: ImageSelectOption[]
}

type ImageSelectProps = {
  value: string
  onValueChange: (next: string) => void
  groups: ImageSelectGroup[]
  /** Full-width row above the groups, e.g. a filter bar's "All types". */
  clearOption?: { value: string; label: string }
  /** Shown in the closed trigger when nothing is selected. */
  placeholder?: string
  /** Short hint inside the dropdown search field. */
  searchPlaceholder?: string
  /** Row shown when the search matches nothing, or there was nothing to pick to begin with. */
  emptyMessage?: string
  /** Tiles per row. 4 suits a full-width trigger; 3 leaves room for longer labels. */
  columns?: 3 | 4
  disabled?: boolean
  className?: string
  /** Target of the field label's `htmlFor` — without it the label is decorative. */
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
  onBlur?: () => void
}

/** cmdk filters on this string and never inspects what the item renders. */
function searchValue(opt: ImageSelectOption): string {
  return `${opt.value} ${opt.label} ${opt.keywords ?? ''}`
}

function findOption(
  groups: ImageSelectGroup[],
  value: string
): ImageSelectOption | undefined {
  if (!value) return undefined
  for (const group of groups) {
    const hit = group.options.find((o) => o.value === value)
    if (hit) return hit
  }
  return undefined
}

/**
 * Single-choice picker that shows each option as a picture.
 *
 * Built on Popover + cmdk rather than `Select`, because the catalogs this exists for run to dozens
 * of entries and a scroll list of that length is unusable without search. Structurally it follows
 * `multi-select.tsx`: the primitive owns its trigger as well as its popover, and exposes
 * `id`/`aria-describedby`/`aria-invalid` so `FormImageSelect` can point `Field`'s label and error
 * at it — which is also what lets a filter bar, with no form around it, use the same control.
 *
 * Options lay out as a grid rather than a list because the entries are pictures. cmdk filters on
 * each item's `value` string and never looks at what we render, so the layout costs nothing in
 * search.
 *
 * All copy is caller-supplied. Nothing here is translatable from the inside, so unlike
 * `color-picker.tsx` there is no shared i18n bundle to register.
 */
function ImageSelect({
  value,
  onValueChange,
  groups,
  clearOption,
  placeholder,
  searchPlaceholder,
  emptyMessage,
  columns = 4,
  disabled,
  className,
  id,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  onBlur,
}: ImageSelectProps) {
  const [open, setOpen] = React.useState(false)
  const selected = findOption(groups, value)

  const choose = (next: string) => {
    onValueChange(next)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          data-slot="image-select"
          id={id}
          type="button"
          variant="outline"
          // A <select> cannot render a grid of images, so this is the closest accurate role.
          role="combobox"
          aria-expanded={open}
          aria-describedby={ariaDescribedBy}
          aria-invalid={ariaInvalid}
          disabled={disabled}
          onBlur={onBlur}
          className={cn(
            'w-full justify-between font-normal',
            !selected && 'text-muted-foreground',
            className
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            {selected?.imageUrl ? (
              <img
                src={selected.imageUrl}
                alt=""
                aria-hidden
                draggable={false}
                decoding="async"
                className="inline-block size-5 shrink-0 select-none object-contain"
              />
            ) : null}
            <span className="truncate">
              {selected?.label ?? clearOption?.label ?? placeholder}
            </span>
          </span>
          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      {/*
        A fixed width rather than `--radix-popover-trigger-width`, which is what `multi-select`
        uses: this panel is a grid, and its triggers range from a full-width wizard row to a
        150px filter-bar control. Neither fits four columns at its own width.
      */}
      <PopoverContent
        className="w-[min(22rem,calc(100vw-2rem))] p-0"
        align="start"
      >
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyMessage}</CommandEmpty>
            {clearOption ? (
              <CommandGroup>
                <CommandItem
                  value={clearOption.label}
                  onSelect={() => choose(clearOption.value)}
                  className={cn(
                    'rounded-md border border-transparent',
                    value === clearOption.value && 'border-primary bg-accent'
                  )}
                >
                  {clearOption.label}
                </CommandItem>
              </CommandGroup>
            ) : null}
            {groups.map((group) => (
              <CommandGroup
                key={group.id}
                heading={group.heading}
                // cmdk lays its items out as a list; this re-grids them without forking
                // `command.tsx`.
                className={cn(
                  '[&_[cmdk-group-items]]:grid [&_[cmdk-group-items]]:gap-1',
                  columns === 3
                    ? '[&_[cmdk-group-items]]:grid-cols-3'
                    : '[&_[cmdk-group-items]]:grid-cols-4'
                )}
              >
                {group.options.map((opt) => (
                  <CommandItem
                    key={opt.value}
                    value={searchValue(opt)}
                    disabled={opt.disabled}
                    onSelect={() => choose(opt.value)}
                    className={cn(
                      'flex-col gap-1 rounded-md border border-transparent px-1 py-2',
                      value === opt.value && 'border-primary bg-accent'
                    )}
                  >
                    {opt.imageUrl ? (
                      <img
                        src={opt.imageUrl}
                        alt=""
                        aria-hidden
                        draggable={false}
                        loading="lazy"
                        decoding="async"
                        className="inline-block size-8 select-none object-contain"
                      />
                    ) : (
                      // Keeps the tile the same height as its neighbours, so a catalog with
                      // partial artwork doesn't render a ragged grid.
                      <span aria-hidden className="block size-8" />
                    )}
                    <span className="w-full truncate text-center text-[0.625rem] leading-tight text-muted-foreground">
                      {opt.label}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export {
  findOption as findImageSelectOption,
  ImageSelect,
  type ImageSelectGroup,
  type ImageSelectOption,
  type ImageSelectProps,
  searchValue as imageSelectSearchValue,
}
