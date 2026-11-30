import type React from 'react'
import { useFormContext } from 'react-hook-form'
import { cn } from '@/core/utils/cn'
import { Input } from '@/shared/components/ui/input'
import { useFieldError } from '../core/useFieldError'
import { Field, fieldErrorId, fieldHintId } from './Field'

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  name: string
  label?: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ReactNode
  placeholder?: string
  requiredMark?: boolean
  /** Muted helper rendered right-aligned on the label row. */
  labelRight?: React.ReactNode
  /** Content anchored inside the field on the right (e.g. a "Saved" badge). */
  trailing?: React.ReactNode
}

export function FormInput({
  name,
  label,
  hint,
  icon,
  placeholder,
  requiredMark,
  labelRight,
  trailing,
  className,
  ...rest
}: Props) {
  const { register } = useFormContext()
  const err = useFieldError(name)
  const inputEl = (
    <Input
      id={name}
      className={cn(icon && 'pl-9', trailing && 'pr-20', className)}
      placeholder={placeholder}
      // `Input` has carried `aria-invalid:border-destructive` since it was written, but nothing
      // ever set the attribute — so a failing text field looked identical to a passing one, and
      // the message below it was the only signal. Matches what FormSelect and the other 12
      // controls already do.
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
      labelRight={labelRight}
    >
      {icon || trailing ? (
        <div className="relative w-full">
          {icon && (
            <span className="pointer-events-none absolute left-3 top-1/2 flex -translate-y-1/2 text-muted-foreground [&_svg]:size-4">
              {icon}
            </span>
          )}
          {inputEl}
          {trailing && (
            <span className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center">
              {trailing}
            </span>
          )}
        </div>
      ) : (
        inputEl
      )}
    </Field>
  )
}
