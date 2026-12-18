import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { filesApi } from '@/modules/common/api/files'
import { auditsApi } from '../api/client'
import { useAuditWrite } from '../api/queries'

/** Upload files and attach each to the audit (optionally to one criterion). */
export function useEvidenceUpload(auditId: string) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const [busyFor, setBusyFor] = useState<string | null>(null)
  const attach = useAuditWrite((v: { fileId: string; itemId: string | null }) =>
    auditsApi.addEvidence(auditId, v.fileId, v.itemId)
  )
  const upload = async (files: File[], itemId: string | null = null) => {
    setBusyFor(itemId ?? 'general')
    try {
      for (const file of files) {
        const f = await filesApi.upload(file)
        await attach.mutateAsync({ fileId: f.id, itemId })
      }
      toast.success(k('evidence.added', { n: files.length }))
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    } finally {
      setBusyFor(null)
    }
  }
  return {
    upload,
    busy: (itemId: string | null = null) => busyFor === (itemId ?? 'general'),
  }
}
