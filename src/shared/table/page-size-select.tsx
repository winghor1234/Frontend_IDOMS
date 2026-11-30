import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { PAGE_SIZE_OPTIONS } from './page-size-options'

export interface PageSizeSelectProps {
  id?: string
  value: number
  options?: readonly number[]
  onChange: (value: number) => void
  triggerClassName?: string
}

/**
 * The "rows per page" dropdown itself, factored out of `DataTablePagination` so
 * `ReportPagination` and the hand-rolled prev/next pages can render the identical control
 * instead of re-implementing the same `<Select>` a 3rd/4th time.
 */
export function PageSizeSelect({
  id,
  value,
  options = PAGE_SIZE_OPTIONS,
  onChange,
  triggerClassName = 'h-8 w-[70px]',
}: PageSizeSelectProps) {
  return (
    <Select value={`${value}`} onValueChange={(next) => onChange(Number(next))}>
      <SelectTrigger id={id} className={triggerClassName}>
        <SelectValue placeholder={value} />
      </SelectTrigger>
      <SelectContent side="top">
        {options.map((size) => (
          <SelectItem key={size} value={`${size}`}>
            {size}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
