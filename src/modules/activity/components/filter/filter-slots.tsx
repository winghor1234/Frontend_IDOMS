import { Check, ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'

export type Choice = { value: string; label: string; count?: number }

/**
 * One slot in the filter sentence. Renders as a word in the sentence rather than a
 * boxed control, which is what lets the whole bar read as a line of English (or Lao)
 * instead of a row of dropdowns.
 */
export function Slot({
  active,
  label,
  children,
}: {
  active: boolean
  label: string
  children: ReactNode
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            'h-8 gap-1.5 rounded-lg border-border/70 px-2.5 font-medium text-sm',
            active && 'border-primary/40 bg-primary/10 text-primary'
          )}
        >
          {label}
          <ChevronDown className="size-3.5 opacity-60" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="max-h-80 w-64 overflow-y-auto"
      >
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function MultiSlot({
  label,
  choices,
  selected,
  onChange,
  allLabel,
}: {
  label: string
  choices: Choice[]
  selected: string[]
  onChange: (next: string[]) => void
  allLabel: string
}) {
  const toggle = (value: string) => {
    onChange(
      selected.includes(value)
        ? selected.filter((v) => v !== value)
        : [...selected, value]
    )
  }
  return (
    <Slot active={selected.length > 0} label={label}>
      <DropdownMenuItem onSelect={() => onChange([])}>
        <Check
          className={cn('size-4', selected.length > 0 && 'opacity-0')}
          aria-hidden
        />
        {allLabel}
      </DropdownMenuItem>
      {choices.length > 0 && <DropdownMenuSeparator />}
      {choices.map((choice) => (
        <DropdownMenuCheckboxItem
          key={choice.value}
          checked={selected.includes(choice.value)}
          onSelect={(e) => {
            // Keep the menu open: picking two actions is one gesture, not two trips.
            e.preventDefault()
            toggle(choice.value)
          }}
        >
          <span className="flex-1 truncate">{choice.label}</span>
          {choice.count !== undefined && (
            <span className="ml-2 text-muted-foreground text-xs tabular-nums">
              {choice.count}
            </span>
          )}
        </DropdownMenuCheckboxItem>
      ))}
    </Slot>
  )
}
