import type React from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import { cn } from '@/core/utils/cn'
import {
  ImageSelect,
  type ImageSelectGroup,
} from '@/shared/components/ui/image-select'
import { useFieldError } from '../core/useFieldError'
import { Field, fieldErrorId, fieldHintId } from './Field'

export type FormImageSelectProps = {
  name: string
  label?: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ReactNode
  requiredMark?: boolean
  className?: string
  groups: ImageSelectGroup[]
  placeholder?: string
  searchPlaceholder?: string
  /** Row shown when nothing matches. See `ImageSelect`. */
  emptyMessage?: string
  columns?: 3 | 4
  disabled?: boolean
  onValueChange?: (value: string) => void
}

/**
 * Single-choice field whose options are pictures — a `FormSelect` for catalogs too long, or too
 * visual, to read as a list of text rows.
 *
 * A thin wrapper by design: everything about the control itself lives in the `ImageSelect`
 * primitive, so the filter bars that use it outside a form get identical behaviour.
 */
export function FormImageSelect({
  name,
  label,
  hint,
  icon,
  requiredMark,
  className,
  onValueChange,
  ...props
}: FormImageSelectProps) {
  const { control } = useFormContext()
  const err = useFieldError(name)

  const selectEl = (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <ImageSelect
          // `id={name}` is what makes the `<Label htmlFor={name}>` that `Field` renders point at
          // something — same wiring as FormSelect. Without it the label is decorative and the
          // trigger announces as unlabelled.
          id={name}
          aria-describedby={
            err ? fieldErrorId(name) : hint ? fieldHintId(name) : undefined
          }
          aria-invalid={err ? true : undefined}
          value={typeof field.value === 'string' ? field.value : ''}
          onValueChange={(next) => {
            field.onChange(next)
            onValueChange?.(next)
          }}
          onBlur={field.onBlur}
          groups={props.groups}
          placeholder={props.placeholder}
          searchPlaceholder={props.searchPlaceholder}
          emptyMessage={props.emptyMessage}
          columns={props.columns}
          disabled={props.disabled}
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
