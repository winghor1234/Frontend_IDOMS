import { MoreVerticalIcon } from 'lucide-react'
import type React from 'react'
import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'

export type SimpleDropdownItem = {
  label: string
  action?: () => void
  icon?: React.ReactNode
  variant?: 'default' | 'destructive'
  disabled?: boolean
  /** Native `title` tooltip — mainly for explaining why a disabled item is disabled. */
  title?: string
}

export type SimpleDropdownProps = {
  items: (SimpleDropdownItem | { type: 'separator' })[]
  triggerLabel?: React.ReactNode
  /** Accessible name for the trigger button — required when `triggerLabel` is icon-only. */
  ariaLabel?: string
  align?: React.ComponentProps<typeof DropdownMenuContent>['align']
  side?: React.ComponentProps<typeof DropdownMenuContent>['side']
  onSelect?: ((event: Event) => void) | undefined
  className?: string
}

export function SimpleDropdown({
  items,
  triggerLabel,
  ariaLabel,
  align = 'end',
  side = 'bottom',
  className,
  onSelect,
}: SimpleDropdownProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={className}
          aria-label={ariaLabel}
        >
          {triggerLabel ?? <MoreVerticalIcon />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} side={side}>
        {items.map((it, idx) => {
          if ('type' in it && it.type === 'separator') {
            // No natural identity for a separator — key off the item right before it (always a
            // real item by construction, never another separator).
            const prev = items[idx - 1]
            const prevLabel = prev && 'label' in prev ? prev.label : idx
            return <DropdownMenuSeparator key={`sep-after-${prevLabel}`} />
          }
          const item = it as SimpleDropdownItem
          return (
            <DropdownMenuItem
              key={item.label}
              onClick={() => {
                item.action?.()
              }}
              onSelect={onSelect}
              data-variant={item.variant}
              disabled={item.disabled}
              title={item.title}
            >
              {item.icon}
              <span>{item.label}</span>
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
