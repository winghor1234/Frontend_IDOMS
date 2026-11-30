import type React from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import { cn } from '@/core/utils/cn'
import {
  MultiSelect,
  type MultiSelectOption,
} from '@/shared/components/ui/multi-select'
import { useFieldError } from '../core/useFieldError'
import { Field, fieldErrorId, fieldHintId } from './Field'

export type FormMultiSelectProps = {
  name: string
  label?: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ReactNode
  requiredMark?: boolean
  className?: string
  options: MultiSelectOption[]
  placeholder?: string
  searchPlaceholder?: string
  /** Row shown when there is nothing to pick. See `MultiSelect`. */
  emptyMessage?: string
  disabled?: boolean
  clearable?: boolean
  maxViewportHeight?: number
  renderOptionLabel?: (opt: MultiSelectOption) => React.ReactNode
  /** Adds a "select all / clear all" row to the dropdown. See `MultiSelect`. */
  selectAll?: { selectLabel: string; clearLabel: string }
  /**
   * Fires with the incoming and the outgoing selection BEFORE the field is written, so a
   * dependent field can be corrected against what was picked (a "preferred" choice that has
   * to stay inside the set, say) while the old value is still readable.
   */
  onValuesChange?: (next: string[], prev: string[]) => void
}

export function FormMultiSelect({
  name,
  label,
  hint,
  icon,
  requiredMark,
  className,
  ...props
}: FormMultiSelectProps) {
  const { control } = useFormContext()
  const err = useFieldError(name)

  const selectEl = (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <MultiSelect
          // `id={name}` is what makes the `<Label htmlFor={name}>` that `Field`
          // renders point at something — same wiring as FormSelect. Without it
          // the label is decorative and the trigger announces as unlabelled.
          id={name}
          aria-describedby={
            err ? fieldErrorId(name) : hint ? fieldHintId(name) : undefined
          }
          aria-invalid={err ? true : undefined}
          values={Array.isArray(field.value) ? (field.value as string[]) : []}
          onValuesChange={(vals) => {
            props.onValuesChange?.(
              vals,
              Array.isArray(field.value) ? (field.value as string[]) : []
            )
            field.onChange(vals)
          }}
          options={props.options}
          placeholder={props.placeholder}
          searchPlaceholder={props.searchPlaceholder}
          emptyMessage={props.emptyMessage}
          disabled={props.disabled}
          clearable={props.clearable}
          maxViewportHeight={props.maxViewportHeight}
          renderOptionLabel={props.renderOptionLabel}
          selectAll={props.selectAll}
        />
      )}
    />
  )

  return (
    <Field
      name={name}
      label={label}
      hint={hint}
      requiredMark={requiredMark}
      className={className}
    >
      {icon ? (
        <div className="relative w-full">
          <span className="pointer-events-none absolute left-3 top-1/2 flex -translate-y-1/2 text-muted-foreground [&_svg]:size-4">
            {icon}
          </span>
          <div className={cn(icon && 'pl-9')}>{selectEl}</div>
        </div>
      ) : (
        selectEl
      )}
    </Field>
  )
}
