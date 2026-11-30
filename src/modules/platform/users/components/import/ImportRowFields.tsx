import { useTranslation } from 'react-i18next'

import { FormInput, FormSelect, FormTextarea } from '@/shared/components/form'
import type { LabelledOption } from '@/shared/import/review'

const k = (suffix: string) => `users.import.${suffix}`

export interface ImportRowFieldsProps {
  prefix: string
  roleOptions: LabelledOption[]
}

/**
 * The editable columns of one user row.
 *
 * Every field here is in `USER_INLINE_FIELDS`, and that is a contract: a problem naming a column
 * this component does not render falls back to the row banner instead of being handed to an input
 * nobody can see. Add a field here, add it there.
 *
 * `role` is a picker rather than free text even though the sheet supplies a plain name, because
 * picking from the list IS the fix for the rejection it carries — an operator who has to retype
 * "Manager" exactly is one typo away from the same error.
 */
export function ImportRowFields({ prefix, roleOptions }: ImportRowFieldsProps) {
  const { t } = useTranslation()
  const label = (key: string) => t(k(`fields.${key}`))

  return (
    <div className="grid grid-cols-1 gap-x-4 gap-y-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
      <div className="lg:col-span-3">
        <FormInput
          name={`${prefix}.email`}
          label={label('email')}
          type="email"
          placeholder="noy@example.la"
          requiredMark
        />
      </div>
      <div className="lg:col-span-3">
        <FormInput
          name={`${prefix}.name`}
          label={label('name')}
          placeholder="Noy Souk"
        />
      </div>
      <div className="lg:col-span-2">
        <FormSelect
          name={`${prefix}.role`}
          label={label('role')}
          options={roleOptions}
          placeholder={t(k('rolePlaceholder'))}
          requiredMark
        />
      </div>
      <div className="lg:col-span-2">
        <FormInput name={`${prefix}.staff_id`} label={label('staffId')} />
      </div>
      <div className="lg:col-span-2">
        <FormInput name={`${prefix}.staff_title`} label={label('staffTitle')} />
      </div>
      <div className="sm:col-span-2 lg:col-span-6">
        <FormTextarea
          name={`${prefix}.staff_note`}
          label={label('staffNote')}
          rows={2}
          className="max-h-28 min-h-[2.5rem] resize-y"
        />
      </div>
      <div className="lg:col-span-3">
        {/* Plain text on purpose: the badge code is checked (shape and permission) by the dry run,
            which names this cell, and a blank keeps whatever the member already has. */}
        <FormInput
          name={`${prefix}.barcode`}
          label={label('barcode')}
          hint={t(k('barcodeHint'))}
        />
      </div>
    </div>
  )
}
