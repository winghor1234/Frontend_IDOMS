import type React from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { Button } from '@/shared/components/ui/button'
import { ColorPicker } from '@/shared/components/ui/color-picker'
import { normalizeHex } from '@/shared/components/ui/color-picker-utils'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/components/ui/popover'
import { useFieldError } from '../core/useFieldError'
import { Field, fieldErrorId, fieldHintId } from './Field'

type Props = {
  name: string
  label?: React.ReactNode
  hint?: React.ReactNode
  requiredMark?: boolean
  disabled?: boolean
  className?: string
  placeholder?: string
  /** Override the picker's default tint-friendly swatch row. */
  presets?: readonly string[]
  /** Show the "no colour" control inside the popover. Defaults to true. */
  allowClear?: boolean
}

/**
 * Hex colour field, backed by the `ColorPicker` primitive rather than the browser's native
 * `<input type="color">` (which is unstyleable, inconsistent across platforms and has no
 * keyboard story).
 *
 * The stored contract is shared with `brand_color` on organizations: `''` when cleared,
 * lowercase `#rrggbb` otherwise, `null` once the payload mapper has run.
 */
export function FormColorPicker({
  name,
  label,
  hint,
  requiredMark,
  disabled,
  className,
  placeholder,
  presets,
  allowClear,
}: Props) {
  const { t } = useTranslation()
  const { control } = useFormContext()
  const error = useFieldError(name)

  return (
    <Field name={name} label={label} hint={hint} requiredMark={requiredMark}>
      <Controller
        control={control}
        name={name}
        render={({ field }) => {
          const value = typeof field.value === 'string' ? field.value : ''
          const swatch = normalizeHex(value)
          return (
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  // `id` is what makes `Field`'s `<Label htmlFor={name}>` focus this control.
                  id={name}
                  type="button"
                  variant="outline"
                  disabled={disabled}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={
                    error
                      ? fieldErrorId(name)
                      : hint
                        ? fieldHintId(name)
                        : undefined
                  }
                  className={cn(
                    'h-9 w-full justify-start gap-2 font-normal',
                    className
                  )}
                  onBlur={field.onBlur}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'inline-block size-5 shrink-0 rounded-md border border-border',
                      // A checkerboard would imply transparency; a plain muted chip reads as
                      // "nothing chosen", which is what an empty value actually means.
                      !swatch && 'bg-muted'
                    )}
                    style={swatch ? { backgroundColor: swatch } : undefined}
                  />
                  <span
                    className={cn(
                      'truncate',
                      // Uppercase + monospace is for the hex itself; the empty-state label is
                      // prose and must not be shouted.
                      swatch
                        ? 'font-mono text-xs uppercase'
                        : 'text-muted-foreground text-sm'
                    )}
                  >
                    {swatch ?? placeholder ?? t('colorPicker.empty')}
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-64">
                <ColorPicker
                  value={value}
                  onChange={field.onChange}
                  presets={presets}
                  allowClear={allowClear}
                  disabled={disabled}
                />
              </PopoverContent>
            </Popover>
          )
        }}
      />
    </Field>
  )
}
