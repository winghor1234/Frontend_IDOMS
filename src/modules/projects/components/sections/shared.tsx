import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/shared/components/ui/button'
import type { ProjectDetail } from '../../model/types'

export interface SectionProps {
  project: ProjectDetail
  onDone: () => void
}

export const nul = (s: string): string | null => (s.trim() ? s.trim() : null)
export const num = (s: string): number | null =>
  s.trim() === '' ? null : Number(s)

export function Actions({
  busy,
  onSave,
  error,
}: {
  busy: boolean
  onSave: () => void
  error?: string
}) {
  const { t } = useTranslation()
  return (
    <div className="mt-5 space-y-2">
      {error && <p className="m-0 text-red-600 text-sm">{error}</p>}
      <Button onClick={onSave} disabled={busy}>
        {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {t('modules.projects.common.save')}
      </Button>
    </div>
  )
}
