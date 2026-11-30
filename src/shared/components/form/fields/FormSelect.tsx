import type React from 'react'
import type { FieldPath, FieldValues } from 'react-hook-form'
import { Controller, useFormContext } from 'react-hook-form'
import { cn } from '@/core/utils/cn'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { useFieldError } from '../core/useFieldError'
import { Field, fieldErrorId, fieldHintId } from './Field'

/** `disabled` renders the option greyed-out but still visible — use it when the choice is
 *  unavailable for a reason the operator should SEE, rather than filtering it away. */
type Option = { label: React.ReactNode; value: string; disabled?: boolean }

type Props<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
> = {
  name: TName
  label?: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ReactNode
  options: Option[]
  placeholder?: string
  requiredMark?: boolean
  disabled?: boolean
  clearable?: boolean
  clearLabel?: React.ReactNode
  onValueChange?: (value: string) => void
}

const CLEAR_SENTINEL = '__none__'

export function FormSelect<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({
  name,
  label,
  hint,
  icon,
  options,
  placeholder,
  requiredMark,
  disabled,
  clearable,
  clearLabel,
  onValueChange,
}: Props<TFieldValues, TName>) {
  const { control } = useFormContext<TFieldValues>()
  const err = useFieldError(name)
  const renderableOptions = options.filter((o) => o.value !== '')
  const selectEl = (
    <Controller
      control={control}
      name={name}
      render={({ field }) => {
        const currentValue =
          field.value === null || field.value === undefined
            ? ''
            : String(field.value)
        // Full text for the trigger's `title` — the visible value truncates with an
        // ellipsis once it's wider than the trigger, so this is how a long option (a
        // branch's full name, say) stays readable on hover instead of just cut off.
        const selectedOption = renderableOptions.find(
          (o) => o.value === currentValue
        )
        const selectedLabel =
          typeof selectedOption?.label === 'string'
            ? selectedOption.label
            : undefined
        return (
          <Select
            /*
              Radix matches the selected item by string identity, so a numeric
              field value (a `z.coerce.number()` default like `120`) matched no
              `<SelectItem value="120">` and the trigger rendered blank — not even
              the placeholder, which only shows for an empty value.
            */
            value={currentValue}
            onValueChange={(value) => {
              // Radix emits '' on its own — on mount before the items have registered against
              // a controlled value, and when the selected item unmounts — never for a choice:
              // clearing goes through CLEAR_SENTINEL. Passing that '' on wiped a value an
              // effect had just written (a form's preferred-default value).
              if (value === '') return
              const next = value === CLEAR_SENTINEL ? '' : value
              field.onChange(next)
              onValueChange?.(next)
            }}
            disabled={disabled}
          >
            {/*
              `id={name}` is what makes the `<Label htmlFor={name}>` that `Field`
              renders actually refer to something. Without it the label was
              decorative: clicking it did nothing and screen readers announced the
              control as unlabelled.
            */}
            <SelectTrigger
              id={name}
              title={selectedLabel}
              aria-describedby={
                err ? fieldErrorId(name) : hint ? fieldHintId(name) : undefined
              }
              aria-invalid={err ? true : undefined}
              className={cn('w-full', icon && 'pl-9')}
            >
              <SelectValue placeholder={placeholder ?? 'Select...'} />
            </SelectTrigger>
            <SelectContent>
              {clearable ? (
                <SelectItem value={CLEAR_SENTINEL}>
                  {clearLabel ?? '—'}
                </SelectItem>
              ) : null}
              {renderableOptions.map((o) => (
                <SelectItem key={o.value} value={o.value} disabled={o.disabled}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )
      }}
    />
  )
  return (
    <Field name={name} label={label} hint={hint} requiredMark={requiredMark}>
      {icon ? (
        <div className="relative w-full">
          <span className="pointer-events-none absolute left-3 top-1/2 flex -translate-y-1/2 text-muted-foreground [&_svg]:size-4">
            {icon}
          </span>
          {selectEl}
        </div>
      ) : (
        selectEl
      )}
    </Field>
  )
}
