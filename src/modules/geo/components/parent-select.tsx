import { Check, ChevronsUpDown } from 'lucide-react'
import { useState } from 'react'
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
import { Input } from '@/shared/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/components/ui/popover'
import type { GeoOption } from '../model/types'

export interface OptionGroup {
  key: string
  label?: string
  items: GeoOption[]
}

/**
 * Plain "contains" match on names / code / group (cmdk's default is fuzzy, which lists half the
 * country for one Lao letter). The item value is the id, so it is left out of the match.
 */
const contains = (_id: string, search: string, keywords: string[] = []) =>
  keywords.join(' ').toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0

/**
 * The form's parent picker with a search box: a province list, or every district grouped by
 * province (typing a province name lists its districts). When the parent cannot change it
 * shows the saved name.
 */
export function ParentSelect({
  id,
  value,
  groups,
  placeholder,
  searchPlaceholder,
  emptyText,
  invalid,
  lockedLabel,
  onChange,
}: {
  id: string
  value: string
  groups: OptionGroup[]
  placeholder: string
  searchPlaceholder: string
  emptyText: string
  invalid?: boolean
  /** Set = the parent is locked; shown read-only. */
  lockedLabel?: string
  onChange: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  if (lockedLabel !== undefined)
    return <Input id={id} disabled value={lockedLabel} />

  const picked = groups.flatMap((g) => g.items).find((o) => o.id === value)
  const choose = (optionId: string) => {
    onChange(optionId)
    setOpen(false)
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid}
          className="w-full justify-between font-normal"
        >
          <span className={cn('truncate', !picked && 'text-muted-foreground')}>
            {picked ? `${picked.name_lo} · ${picked.code}` : placeholder}
          </span>
          <ChevronsUpDown aria-hidden className="size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-(--radix-popover-trigger-width) p-0"
        align="start"
      >
        <Command filter={contains}>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyText}</CommandEmpty>
            {groups.map((g) => (
              <CommandGroup key={g.key} heading={g.label}>
                {g.items.map((o) => (
                  <CommandItem
                    key={o.id}
                    value={o.id}
                    keywords={[
                      o.name_lo,
                      o.name_en ?? '',
                      o.code,
                      g.label ?? '',
                    ]}
                    onSelect={choose}
                  >
                    <Check
                      aria-hidden
                      className={cn(
                        'size-4',
                        o.id === value ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    <span className="flex-1">{o.name_lo}</span>
                    <span className="font-mono text-muted-foreground text-xs">
                      {o.code}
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
