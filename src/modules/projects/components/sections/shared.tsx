import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { FormGrid } from '@/modules/common/components/field'
import type { ProjectDetail } from '../../model/types'

export interface SectionProps {
  project: ProjectDetail
  /** The `<form id>` that the editor's save bar submits. */
  formId: string
  /** Called after a successful save (the editor then moves on or stays). */
  onSaved: () => void
}

export const nul = (s: string): string | null => (s.trim() ? s.trim() : null)
export const num = (s: string): number | null =>
  s.trim() === '' ? null : Number(s)

/** A field label with the design's required mark. */
export const req = (label: string) => `${label} *`

/**
 * The save flow every section shares: `fail` shows a validation message, `run` performs the
 * writes, toasts "saved" and hands over to the editor — or shows the API error inline.
 */
export function useSectionSave(onSaved: () => void) {
  const { t } = useTranslation()
  const [error, setError] = useState<string>()
  async function run(write: () => Promise<unknown>) {
    setError(undefined)
    try {
      await write()
      toast.success(t('modules.common.saved'))
      onSaved()
    } catch (e) {
      setError(errorText(e, t('modules.common.loadError')))
    }
  }
  return { error, fail: setError, run }
}

/** The section's `<form>`: two-column grid, inline error, submitted by the save bar. */
export function SectionForm({
  id,
  onSubmit,
  error,
  children,
}: {
  id: string
  onSubmit: () => void
  error?: string
  children: React.ReactNode
}) {
  return (
    <form
      id={id}
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
    >
      <FormGrid>{children}</FormGrid>
      {error && (
        <p role="alert" className=" mt-4 mb-0 text-red-600 text-sm">
          {error}
        </p>
      )}
    </form>
  )
}
