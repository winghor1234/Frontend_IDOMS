import type React from 'react'
import type { FieldPath, FieldValues } from 'react-hook-form'
import { Controller, useFormContext } from 'react-hook-form'
import { Switch } from '@/shared/components/ui/switch'
import { useFieldError } from '../core/useFieldError'
import { cx } from '../utils/cx'
import { toErrorMessage } from '../utils/error'
import { fieldErrorId } from './Field'

type Props<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
> = {
  name: TName
  label?: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ReactNode
  requiredMark?: boolean
  className?: string
  /** Renders the switch read-only. The field keeps its value and still submits — this is for
   *  settings that exist but cannot be changed in the current context, not for hiding them. */
  disabled?: boolean
  /**
   * Extra content rendered below the label row, still inside the bordered box.
   * Kept as a SIBLING of the `<label>`, never nested inside it — anything interactive
   * placed inside the label (a link, a copy button) would toggle the switch on click.
   */
  footer?: React.ReactNode
}

export function FormSwitch<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({
  name,
  label,
  hint,
  icon,
  requiredMark,
  className,
  disabled,
  footer,
}: Props<TFieldValues, TName>) {
  const { control } = useFormContext<TFieldValues>()
  const err = useFieldError(name)

  return (
    <div className={cx('w-full', className)}>
      <div
        className={cx(
          'rounded-lg border bg-background transition-colors',
          'border-border/80 focus-within:border-accent/50 focus-within:ring-2 focus-within:ring-accent/20',
          err && 'border-destructive/50'
        )}
      >
        <div className="flex items-center justify-between gap-2 py-1.5 px-3">
          <label
            htmlFor={name}
            className={cx(
              'flex min-w-0 flex-1 items-center gap-3',
              disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
            )}
          >
            {icon ? (
              <span className="flex shrink-0 text-muted-foreground [&_svg]:size-5">
                {icon}
              </span>
            ) : null}
            <span className="min-w-0 flex-1">
              {label != null ? (
                <span className="block text-sm font-medium text-foreground">
                  {label}
                  {requiredMark ? (
                    <span className="text-destructive"> *</span>
                  ) : null}
                </span>
              ) : null}
              {hint != null ? (
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {hint}
                </span>
              ) : null}
            </span>
          </label>
          <Controller
            control={control}
            name={name}
            render={({ field }) => (
              <Switch
                id={name}
                checked={!!field.value}
                disabled={disabled}
                onCheckedChange={(v: boolean) => field.onChange(v)}
                // This control does not go through `Field`, so it has to wire its own error up —
                // see the sibling `<p>`. Without it a failing switch was styled red and announced
                // nothing, unlike every field that does.
                aria-describedby={err ? fieldErrorId(name) : undefined}
                aria-invalid={err ? true : undefined}
                // The base `Switch` paints a checked track in `bg-primary`. This used to override
                // it with `bg-accent` — the 8 % brand HOVER tint — so a switch looked off when it
                // was on and operators saved the wrong setting. Never restyle the track here.
                className="shrink-0"
              />
            )}
          />
        </div>
        {footer ? (
          <div className="border-border/60 border-t px-3 py-2">{footer}</div>
        ) : null}
      </div>
      {err ? (
        <p
          id={fieldErrorId(name)}
          role="alert"
          className="mt-1 text-xs text-destructive"
        >
          {toErrorMessage(
            err && typeof err === 'object' && 'message' in err
              ? (err as { message?: unknown }).message
              : undefined
          )}
        </p>
      ) : null}
    </div>
  )
}
