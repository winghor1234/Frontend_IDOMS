import * as React from 'react'
import { useFormContext, useFormState } from 'react-hook-form'
import { getByDotPath } from '../utils/dotPath'

/**
 * A message for a field that React Hook Form knows nothing about.
 *
 * The Excel import review grids run **without a zod resolver on purpose** — a resolver makes
 * `handleSubmit` refuse to fire while any row is invalid, which is the all-or-nothing gate that made
 * a 300-row file with 3 bad rows unimportable (see the Users import review grid). Their
 * problems are therefore computed into a per-row verdict rather than `formState.errors`, and routing
 * them through `setError` would reinstate exactly that gate.
 *
 * So they publish a lookup here instead. Every `Form*` control already asks {@link useFieldError}
 * for its message and its red ring, so one context reaches all of them without a new prop on the
 * shared form API.
 *
 * A lookup FUNCTION rather than a `Map` because the caller decides how a name resolves — a grid
 * can roll `items.0.start` up to the control registered on the array — and because it
 * lets the caller account for which messages were consumed, so an unplaceable one can fall back to
 * the row banner instead of vanishing.
 */
export type ExternalFieldErrorLookup = (
  name: string
) => { message: string } | undefined

const ExternalFieldErrorContext =
  React.createContext<ExternalFieldErrorLookup | null>(null)

/**
 * Publish external messages to every field rendered underneath.
 *
 * Mount nothing and the context stays `null`, so the ~19 controls that read it behave exactly as
 * they did before this existed.
 */
export const ExternalFieldErrorProvider = ExternalFieldErrorContext.Provider

export function useFieldError(name: string) {
  const { control } = useFormContext()
  const { errors } = useFormState({ control, name })
  const external = React.useContext(ExternalFieldErrorContext)
  // RHF wins. Should a resolver ever be added to one of these grids, a real validation failure must
  // not end up competing with an externally-published message for the same input.
  return getByDotPath(errors, name) ?? external?.(name)
}
