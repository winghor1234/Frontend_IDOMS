import { Check, ChevronsUpDown } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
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
import { listTimeZones } from '@/shared/lib/timezones'

export function TimezoneCombobox({
  value,
  onChange,
  disabled,
}: {
  /** IANA zone, or null for "System default". */
  value: string | null
  onChange: (tz: string | null) => void
  disabled?: boolean
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.me.prefs' })
  const [open, setOpen] = useState(false)
  const zones = useMemo(listTimeZones, [])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className="w-64 justify-between font-normal"
        >
          <span className="truncate">{value ?? k('tzSystem')}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="start">
        <Command>
          <CommandInput placeholder={k('tzSearch')} />
          <CommandList>
            <CommandEmpty>{k('tzNone')}</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="System default"
                onSelect={() => {
                  onChange(null)
                  setOpen(false)
                }}
              >
                <Check
                  className={cn(
                    'mr-2 h-4 w-4',
                    value === null ? 'opacity-100' : 'opacity-0'
                  )}
                />
                {k('tzSystem')}
              </CommandItem>
              {zones.map((zone) => (
                <CommandItem
                  key={zone}
                  value={zone}
                  onSelect={() => {
                    onChange(zone)
                    setOpen(false)
                  }}
                >
                  <Check
                    className={cn(
                      'mr-2 h-4 w-4',
                      value === zone ? 'opacity-100' : 'opacity-0'
                    )}
                  />
                  {zone}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
