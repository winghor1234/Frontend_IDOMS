import type { ReactNode } from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import { cn } from '@/core/utils/cn'
import {
  Field,
  fieldErrorId,
  fieldHintId,
} from '@/shared/components/form/fields/Field'
import {
  InfiniteMultiCombobox,
  type InfiniteMultiComboboxProps,
} from '@/shared/components/ui/infinite-multi-combobox'
import { useFieldError } from '../core/useFieldError'

type FormInfiniteMultiComboboxProps<T> = Omit<
  InfiniteMultiComboboxProps<T>,
  'values' | 'onValuesChange' | 'id' | 'aria-describedby' | 'aria-invalid'
> & {
  name: string
  label?: ReactNode
  hint?: ReactNode
  icon?: ReactNode
  requiredMark?: boolean
  /** Fires with the incoming and outgoing selection before the field is written. */
  onValuesChange?: (next: string[], prev: string[]) => void
}

/** `InfiniteMultiCombobox` bound to a string-array field — the multi-value `FormInfiniteCombobox`. */
export function FormInfiniteMultiCombobox<T>({
  name,
  label,
  hint,
  icon,
  requiredMark,
  onValuesChange,
  ...combobox
}: FormInfiniteMultiComboboxProps<T>) {
  const { control } = useFormContext()
  const err = useFieldError(name)

  const comboboxEl = (
    <Controller
      control={control}
      name={name as never}
      render={({ field }) => {
        const current = Array.isArray(field.value)
          ? (field.value as string[])
          : []
        return (
          <InfiniteMultiCombobox<T>
            {...combobox}
            // Same wiring as FormMultiSelect: the `<Label htmlFor={name}>` must point somewhere.
            id={name}
            aria-describedby={
              err ? fieldErrorId(name) : hint ? fieldHintId(name) : undefined
            }
            aria-invalid={err ? true : undefined}
            values={current}
            onValuesChange={(next) => {
              onValuesChange?.(next, current)
              field.onChange(next)
            }}
          />
        )
      }}
    />
  )

  return (
    <Field name={name} label={label} hint={hint} requiredMark={requiredMark}>
      {icon ? (
        <div className="relative w-full">
          <span className="pointer-events-none absolute top-5 left-3 flex -translate-y-1/2 text-muted-foreground [&_svg]:size-4">
            {icon}
          </span>
          <div className={cn(icon && '[&>div>button]:pl-9')}>{comboboxEl}</div>
        </div>
      ) : (
        comboboxEl
      )}
    </Field>
  )
}
