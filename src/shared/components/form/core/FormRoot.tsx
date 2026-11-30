import type React from 'react'
import {
  type FieldValues,
  FormProvider as FormProviderReactHookForm,
  type SubmitErrorHandler,
  type UseFormReturn,
} from 'react-hook-form'
import { cx } from '../utils/cx'

type Props<T extends FieldValues> = {
  methods: UseFormReturn<T>
  onSubmit: (values: T) => void | Promise<void>
  /** Called instead of `onSubmit` when validation fails — e.g. to navigate to whichever
   *  section of a multi-tab form actually owns the failing field. Defaults to RHF's own
   *  no-op behavior (focus the first invalid field) when omitted. */
  onInvalid?: SubmitErrorHandler<T>
  className?: string
  children: React.ReactNode
  /**
   * When false, the form element ignores submit events (e.g. Enter in inputs or implicit submit buttons).
   * Call `methods.handleSubmit(onSubmit)()` from a `type="button"` click for explicit submits (e.g. "skip to submit" in a wizard).
   */
  allowFormSubmit?: boolean
}

export function FormProvider<T extends FieldValues>({
  methods,
  onSubmit,
  onInvalid,
  className,
  children,
  allowFormSubmit = true,
}: Props<T>) {
  return (
    <FormProviderReactHookForm {...methods}>
      <form
        onSubmit={(e) => {
          if (!allowFormSubmit) {
            e.preventDefault()
            return
          }
          void methods.handleSubmit(onSubmit, onInvalid)(e)
        }}
        // `min-w-0`: `DialogContent`/`PopoverContent` are CSS grid containers, so this
        // `<form>` is a grid item — its default `min-width: auto` refuses to shrink below
        // an unbounded-width descendant (e.g. a long Select value), which silently drags
        // the whole dialog's content past its own edge instead of letting that descendant
        // truncate. `min-w-0` opts back into shrinking; inert wherever the form isn't
        // inside a width-constrained flex/grid ancestor.
        className={cx('min-w-0 space-y-6', className)}
        noValidate
      >
        {children}
      </form>
    </FormProviderReactHookForm>
  )
}
