import type React from 'react'
import { Label } from '@/shared/components/ui/label'
import { useFieldError } from '../core/useFieldError'
import { cx } from '../utils/cx'
import { toErrorMessage } from '../utils/error'

/** Id of the hint paragraph a control should reference via `aria-describedby`. */
export const fieldHintId = (name: string) => `${name}-hint`

/** Id of the error paragraph a control should reference via `aria-describedby`. */
export const fieldErrorId = (name: string) => `${name}-error`

type Props = {
  name: string
  label?: React.ReactNode
  hint?: React.ReactNode
  requiredMark?: boolean
  /** Keep the label in the accessibility tree but hide it visually — for controls
   *  whose section heading already reads as the label to sighted users. */
  srOnlyLabel?: boolean
  className?: string
  children: React.ReactNode
  /** Muted helper rendered right-aligned on the label row (e.g. "Set 0% if tax-exempt"). */
  labelRight?: React.ReactNode
  /** Rendered between the control and the hint/error — e.g. a row of preset chips. */
  belowControl?: React.ReactNode
  /**
   * DOM id for the label/hint/error triad — defaults to `name`. Override it when the SAME
   * RHF field is rendered more than once on a page (e.g. `current_stock` mirrored into a
   * branch ledger row): two elements sharing `id="current_stock"` breaks `htmlFor` (the
   * label always points at whichever one is first in the DOM) and duplicates the error
   * paragraph's id. `name` still drives the RHF binding and error lookup either way.
   */
  id?: string
}

export function Field({
  name,
  label,
  hint,
  requiredMark,
  srOnlyLabel,
  className,
  children,
  labelRight,
  belowControl,
  id = name,
}: Props) {
  const err = useFieldError(name)
  return (
    <div className={cx('w-full', className)}>
      {label && !labelRight && (
        <Label
          htmlFor={id}
          className={cx(
            'mb-1 block font-medium text-sm',
            srOnlyLabel && 'sr-only'
          )}
        >
          {label}
          {requiredMark ? <span className="text-red-600"> *</span> : null}
        </Label>
      )}
      {label && labelRight && (
        <div className="mb-1 flex items-baseline justify-between gap-2">
          <Label
            htmlFor={id}
            className={cx('font-medium text-sm', srOnlyLabel && 'sr-only')}
          >
            {label}
            {requiredMark ? <span className="text-red-600"> *</span> : null}
          </Label>
          <span className="shrink-0 text-muted-foreground text-xs">
            {labelRight}
          </span>
        </div>
      )}
      {children}
      {belowControl}
      {/*
        Stable ids so a control can point `aria-describedby` at its own hint or
        error. `role="alert"` makes a validation failure announce itself instead of
        appearing silently below a control the user has already left.
      */}
      {!err && hint ? (
        <p id={fieldHintId(id)} className="mt-1 text-muted-foreground text-xs">
          {hint}
        </p>
      ) : null}
      {err ? (
        <p
          id={fieldErrorId(id)}
          role="alert"
          className="mt-1 text-red-600 text-xs"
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
