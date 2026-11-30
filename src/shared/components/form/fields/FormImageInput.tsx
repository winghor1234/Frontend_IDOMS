import { useFormContext, useWatch } from 'react-hook-form'

import {
  ImageInput,
  type ImageInputProps,
} from '@/shared/components/image-editor'

import { Field } from './Field'

export type FormImageInputProps = Omit<
  ImageInputProps,
  'value' | 'existingUrl' | 'removed' | 'onChange'
> & {
  /** Field holding the staged `File`. Defaults to `image_file`. */
  name?: string
  /** Field holding the already-stored URL (preview only). */
  urlName?: string
  /** Field flagging "the user cleared the stored image". */
  removedName?: string
  label?: React.ReactNode
  hint?: React.ReactNode
  requiredMark?: boolean
  className?: string
}

/**
 * RHF adapter for `ImageInput`.
 *
 * Writes the same `image_file` / `image_url` / `image_removed` triple the modules already stage,
 * so the post-save reconcilers (`syncPaymentMethodImage`, `syncCatalogMediaFromForm`) keep working
 * without a schema change — the editor only changes *which* `File` lands in the form.
 */
export function FormImageInput({
  name = 'image_file',
  urlName = 'image_url',
  removedName = 'image_removed',
  label,
  hint,
  requiredMark,
  className,
  ...props
}: FormImageInputProps) {
  const { setValue } = useFormContext()

  const file = useWatch({ name }) as File | null | undefined
  const url = useWatch({ name: urlName }) as string | undefined
  const removed = Boolean(useWatch({ name: removedName }))

  return (
    <Field
      name={name}
      label={label}
      hint={hint}
      requiredMark={requiredMark}
      className={className}
    >
      <ImageInput
        {...props}
        value={file instanceof File ? file : null}
        existingUrl={url || null}
        removed={removed}
        onChange={({ file: next, removed: nextRemoved }) => {
          setValue(name, next, { shouldDirty: true })
          setValue(removedName, nextRemoved, { shouldDirty: true })
        }}
      />
    </Field>
  )
}
