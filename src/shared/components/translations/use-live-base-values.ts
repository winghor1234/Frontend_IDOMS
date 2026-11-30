import { useFormContext, useWatch } from 'react-hook-form'

/**
 * Live values of the translatable fields off the ambient react-hook-form instance — what the
 * vendor is typing into the entity's own base-language inputs right now, not what was last
 * fetched. Feeds the create-mode synthesized item so its greyed placeholder and
 * copy-from-base work before the record has ever been saved.
 *
 * Always called from inside one of the five module forms/editors, each already wrapped in its
 * own `<FormProvider>` — this reads that same instance rather than opening a second one, the
 * same assumption `PortionSetSizesSection` and every other `useFormContext()` call site here
 * already makes.
 *
 * `baseFieldPath` maps a translatable column name to its RHF path, identity by default. Every
 * field this card supports today (`name`, `description`) sits at the form's top level; a
 * nested entity (a menu's modifier-group option, say) would live at e.g. `groups.2.name` —
 * this hook stays a one-line change at that call site rather than a rewrite when that day comes.
 */
export function useLiveBaseValues(
  fields: readonly string[],
  fallback: Record<string, string | null | undefined>,
  baseFieldPath: (field: string) => string = (field) => field
): Record<string, string | null> {
  const { control } = useFormContext()
  const paths = fields.map(baseFieldPath)
  const watched = useWatch({ control, name: paths })

  const values: Record<string, string | null> = {}
  fields.forEach((field, i) => {
    const raw = Array.isArray(watched) ? watched[i] : undefined
    values[field] = typeof raw === 'string' ? raw : (fallback[field] ?? null)
  })
  return values
}
