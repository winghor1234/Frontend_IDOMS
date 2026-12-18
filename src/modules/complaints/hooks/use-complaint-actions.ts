import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { filesApi } from '@/modules/common/api/files'
import { complaintsApi } from '../api/client'
import { useComplaintWrite } from '../api/queries'
import type {
  ComplaintDetail,
  EntryPayload,
  ResolvePayload,
} from '../model/types'

export type ComplaintDialog =
  | 'assign'
  | 'entry'
  | 'resolve'
  | 'reject'
  | 'close'
  | 'link'
  | 'who'

/** The detail page's steps and dialogs: one mutation runs whichever call, then toasts. */
export function useComplaintActions(c: ComplaintDetail) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints.detail.toast',
  })
  const [dialog, setDialog] = useState<ComplaintDialog | null>(null)
  const [uploading, setUploading] = useState(false)
  const write = useComplaintWrite((call: () => Promise<ComplaintDetail>) =>
    call()
  )

  const run = async (call: () => Promise<ComplaintDetail>, ok: string) => {
    try {
      await write.mutateAsync(call)
      toast.success(ok)
      setDialog(null)
      return true
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
      return false
    }
  }

  return {
    dialog,
    open: setDialog,
    close: () => setDialog(null),
    busy: write.isPending,
    uploading,
    step: (s: 'receive' | 'review' | 'start') =>
      run(() => complaintsApi.step(c.id, s), k(s)),
    addEntry: (v: EntryPayload) =>
      run(() => complaintsApi.addEntry(c.id, v), k('entry')),
    resolve: (v: ResolvePayload) =>
      run(
        () => complaintsApi.resolve(c.id, v),
        k(v.notify ? 'resolvedNotify' : 'resolved')
      ),
    reject: (reason: string) =>
      run(() => complaintsApi.reject(c.id, reason), k('rejected')),
    closeCase: (note: string | null) =>
      run(() => complaintsApi.close(c.id, note), k('closed')),
    link: (projectId: string) =>
      run(() => complaintsApi.link(c.id, projectId), k('linked')),
    upload: async (files: File[]) => {
      setUploading(true)
      try {
        for (const file of files) {
          const f = await filesApi.upload(file)
          await write.mutateAsync(() => complaintsApi.addFile(c.id, f.id))
        }
        toast.success(k('file'))
      } catch (e) {
        toast.error(errorText(e, t('modules.common.loadError')))
      } finally {
        setUploading(false)
      }
    },
  }
}

export type ComplaintActions = ReturnType<typeof useComplaintActions>
