import type React from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import TagsInput from '@/shared/components/ui/tags-input'
import { useFieldError } from '../core/useFieldError'
import { Field, fieldErrorId, fieldHintId } from './Field'

export interface FormTagsInputProps {
  name: string
  suggestions?: string[]
  label?: React.ReactNode
  placeholder?: string
  maxTags?: number
  maxLength?: number
  hint?: React.ReactNode
  disabled?: boolean
  className?: string
  icon?: React.ReactNode
  requiredMark?: boolean
  /** Hide the label visually while keeping it associated with the entry. */
  srOnlyLabel?: boolean
  /** Localized accessible name for each tag's remove button. */
  removeTagLabel?: (tag: string) => string
}

export function FormTagsInput({
  name,
  suggestions = [],
  label,
  placeholder,
  maxTags,
  maxLength,
  hint,
  disabled,
  className,
  icon,
  requiredMark,
  srOnlyLabel,
  removeTagLabel,
}: FormTagsInputProps) {
  const { control } = useFormContext()
  const err = useFieldError(name)

  const content = (
    <Controller
      name={name}
      control={control}
      defaultValue={[]}
      render={({ field, fieldState }) => (
        <TagsInput
          // `Field` renders `<Label htmlFor={name}>`, so the entry must carry
          // that id — without it this control had no accessible name at all.
          inputId={name}
          describedBy={
            err ? fieldErrorId(name) : hint ? fieldHintId(name) : undefined
          }
          removeTagLabel={removeTagLabel}
          tags={Array.isArray(field.value) ? field.value : []}
          onChange={field.onChange}
          suggestions={suggestions}
          label=""
          placeholder={placeholder}
          maxTags={maxTags}
          maxLength={maxLength}
          hint=""
          error={fieldState.error?.message}
          disabled={disabled}
          icon={icon}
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
      srOnlyLabel={srOnlyLabel}
      className={className}
    >
      {content}
    </Field>
  )
}
