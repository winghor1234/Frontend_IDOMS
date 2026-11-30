import { useTranslation } from 'react-i18next'

import { Checkbox } from '@/shared/components/ui/checkbox'

import { sanitizeFieldsFor } from '../label-config-storage'
import {
  type BarcodeFieldCopy,
  barcodeFieldCopyKeys,
} from '../model/domain-spec'
import type { BarcodeLabelConfig, BarcodeLabelField } from '../types'

export interface BarcodeFieldsSectionProps {
  config: BarcodeLabelConfig
  onChange: (next: BarcodeLabelConfig) => void
  /**
   * The fields this domain can actually populate, in print order — normally
   * `visibleFieldsFor(spec)`. A field the domain cannot fill is HIDDEN rather than offered and
   * then printed blank: an operator who ticks a field the domain has no value for and gets
   * nothing has been lied to by the UI.
   */
  fields: readonly BarcodeLabelField[]
  /** Per-domain re-wording, e.g. "Job title" instead of the shared "Category badge". */
  fieldCopy?: BarcodeFieldCopy
  disabled?: boolean
}

/** Toggling a checkbox always re-sorts `fields` back to `BARCODE_LABEL_FIELD_ORDER` rather than
 * appending at the end — the array's ORDER is what the renderer prints in, and a v1 UI with no
 * drag-to-reorder should never let checking boxes in a different sequence silently reorder the
 * label. Reordering becomes a real feature later without changing this shape.
 *
 * The re-sort runs through `sanitizeFieldsFor`, the same helper the config loader uses, so a
 * click and a page reload can never disagree about which fields are legal. */
export function BarcodeFieldsSection({
  config,
  onChange,
  fields,
  fieldCopy,
  disabled,
}: BarcodeFieldsSectionProps) {
  const { t } = useTranslation()

  const toggle = (field: BarcodeLabelField, checked: boolean) => {
    const next = checked
      ? [...config.fields, field]
      : config.fields.filter((f) => f !== field)
    onChange({ ...config, fields: sanitizeFieldsFor(next, fields) })
  }

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {fields.map((field) => {
        const id = `barcode-field-${field}`
        const checked = config.fields.includes(field)
        return (
          <label
            key={field}
            htmlFor={id}
            className="flex cursor-pointer items-start gap-2.5 rounded-md border p-2.5 transition-colors has-[button[data-state=checked]]:border-primary/40 has-[button[data-state=checked]]:bg-primary/5"
          >
            <Checkbox
              id={id}
              checked={checked}
              onCheckedChange={(v) => toggle(field, v === true)}
              disabled={disabled}
              className="mt-0.5"
            />
            <span className="min-w-0">
              <span className="block font-medium text-sm">
                {t(barcodeFieldCopyKeys(fieldCopy, field, 'label'))}
              </span>
              <span className="block text-muted-foreground text-xs">
                {t(barcodeFieldCopyKeys(fieldCopy, field, 'hint'))}
              </span>
            </span>
          </label>
        )
      })}
    </div>
  )
}
