import { useTranslation } from 'react-i18next'

import {
  FormInput,
  FormMultiSelect,
  FormSelect,
} from '@/shared/components/form'
import { FormNumberRange } from '@/shared/components/form/fields/FormNumberRange'
import { FormTriState } from '@/shared/components/form/fields/FormTriState'

import type { FilterField, FilterOption } from './types'

/**
 * The ONE place a field `kind` becomes JSX.
 *
 * Everything about a filter panel that used to be per-entity — which control, what it is labelled,
 * how its empty value is spelled — resolves here, from config. Adding a kind is one `case`; adding
 * a filter to an entity touches no component at all.
 *
 * Options arrive already resolved. The renderer has no business knowing that a category list comes
 * from a lookup while a brand list is distinct values scraped off the loaded rows; it takes
 * `FilterOption[]` and the generics stay in the config layer.
 */

export interface FilterFieldRendererProps {
  /** Row/lookup types are erased here — see the note above. */
  field: FilterField<never, never>
  /** RHF path this entity's values live under, e.g. `entities.Users.filters`. */
  namePrefix: string
  options: FilterOption[]
  disabled?: boolean
}

export function FilterFieldRenderer({
  field,
  namePrefix,
  options,
  disabled,
}: FilterFieldRendererProps) {
  const { t } = useTranslation()
  const name = `${namePrefix}.${field.key}`
  const label = t(field.label)

  switch (field.kind) {
    case 'select':
      return (
        <FormSelect
          name={name}
          label={label}
          options={options}
          placeholder={
            field.placeholder ? t(field.placeholder) : t('filters.all')
          }
          disabled={disabled}
          clearable
          clearLabel={t('filters.all')}
        />
      )

    case 'multiselect':
      return (
        <FormMultiSelect
          name={name}
          label={label}
          options={options}
          placeholder={
            field.placeholder ? t(field.placeholder) : t('filters.all')
          }
          disabled={disabled}
          clearable
          selectAll={{
            selectLabel: t('filters.selectAll'),
            clearLabel: t('filters.clearSelection'),
          }}
        />
      )

    case 'boolean':
      return (
        <FormTriState
          name={name}
          label={label}
          anyLabel={t('filters.any')}
          trueLabel={field.trueLabel ? t(field.trueLabel) : t('common.yes')}
          falseLabel={field.falseLabel ? t(field.falseLabel) : t('common.no')}
          disabled={disabled}
        />
      )

    case 'numberRange':
      return (
        <FormNumberRange
          name={name}
          label={label}
          hint={field.unit === 'kip' ? t('filters.wholeKip') : undefined}
          minPlaceholder={t('filters.min')}
          maxPlaceholder={t('filters.max')}
          minLabel={`${label} — ${t('filters.min')}`}
          maxLabel={`${label} — ${t('filters.max')}`}
          // LAK has no minor unit, so a kip bound is always a whole number.
          step={field.step ?? (field.unit === 'kip' ? 1 : undefined)}
          disabled={disabled}
        />
      )

    case 'text':
      return (
        <FormInput
          name={name}
          label={label}
          placeholder={
            field.placeholder ? t(field.placeholder) : t('filters.contains')
          }
          disabled={disabled}
        />
      )

    default:
      return null
  }
}
