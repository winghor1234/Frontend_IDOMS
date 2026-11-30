import type React from 'react'
import { useFormContext } from 'react-hook-form'
import { cn } from '@/core/utils/cn'
import { Textarea } from '@/shared/components/ui/textarea'
import { useFieldError } from '../core/useFieldError'
import { Field, fieldErrorId, fieldHintId } from './Field'

type Props = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  name: string
  label?: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ReactNode
  placeholder?: string
  requiredMark?: boolean
  /** Hide the label visually but keep it as the control's accessible name — for
   *  textareas whose section-card heading already reads as the label. Must be
   *  destructured, not spread: `<textarea srOnlyLabel>` is not a valid DOM attribute. */
  srOnlyLabel?: boolean
}

export function FormTextarea({
  name,
  label,
  hint,
  icon,
  placeholder,
  requiredMark,
  srOnlyLabel,
  className,
  ...rest
}: Props) {
  const { register } = useFormContext()
  const err = useFieldError(name)
  const textareaEl = (
    <Textarea
      id={name}
      className={cn(icon && 'pl-9', className)}
      placeholder={placeholder}
      // See FormInput: `Textarea` styles `aria-invalid` but nothing was setting it.
      aria-describedby={
        err ? fieldErrorId(name) : hint ? fieldHintId(name) : undefined
      }
      aria-invalid={err ? true : undefined}
      {...register(name)}
      {...rest}
    />
  )
  return (
    <Field
      name={name}
      label={label}
      hint={hint}
      requiredMark={requiredMark}
      srOnlyLabel={srOnlyLabel}
    >
      {icon ? (
        <div className="relative w-full">
          <span className="pointer-events-none absolute left-3 top-3 text-muted-foreground [&_svg]:size-4">
            {icon}
          </span>
          {textareaEl}
        </div>
      ) : (
        textareaEl
      )}
    </Field>
  )
}
