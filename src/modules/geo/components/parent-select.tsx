import { Input } from '@/shared/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import type { GeoOption } from '../model/types'

export interface OptionGroup {
  key: string
  label?: string
  items: GeoOption[]
}

/**
 * The form's parent picker: a province list, or every district grouped by province (the
 * design's `<optgroup>` select). When the parent cannot change it shows the saved name.
 */
export function ParentSelect({
  id,
  value,
  groups,
  placeholder,
  invalid,
  lockedLabel,
  onChange,
}: {
  id: string
  value: string
  groups: OptionGroup[]
  placeholder: string
  invalid?: boolean
  /** Set = the parent is locked; shown read-only. */
  lockedLabel?: string
  onChange: (id: string) => void
}) {
  if (lockedLabel !== undefined)
    return <Input id={id} disabled value={lockedLabel} />
  return (
    <Select value={value || undefined} onValueChange={onChange}>
      <SelectTrigger id={id} className="w-full" aria-invalid={invalid}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {groups.map((g) => (
          <SelectGroup key={g.key}>
            {g.label && <SelectLabel>{g.label}</SelectLabel>}
            {g.items.map((o) => (
              <SelectItem key={o.id} value={o.id}>
                {o.name_lo}
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  )
}
