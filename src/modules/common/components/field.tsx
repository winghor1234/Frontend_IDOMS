import { cn } from '@/core/utils/cn'
import { Label } from '@/shared/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'

/** Label + control, half width by default; `full` spans both columns (prototype `.form .full`). */
export function Field({
  label,
  full,
  htmlFor,
  required,
  children,
}: {
  label: string
  full?: boolean
  htmlFor?: string
  /** Shows the red "*" of a required field. */
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div className={cn('space-y-1.5', full && 'sm:col-span-2')}>
      <Label htmlFor={htmlFor} className="font-semibold">
        {label}
        {required && <RequiredMark />}
      </Label>
      {children}
    </div>
  )
}

export function RequiredMark() {
  return (
    <span aria-hidden className="text-(--tone-bad)">
      {' *'}
    </span>
  )
}

export function FormGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
}

export function SimpleSelect<T extends string>({
  id,
  value,
  onChange,
  options,
  placeholder,
}: {
  id?: string
  value: T | ''
  onChange: (v: T) => void
  options: ReadonlyArray<{ value: T; label: string }>
  placeholder?: string
}) {
  return (
    <Select value={value || undefined} onValueChange={(v) => onChange(v as T)}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
