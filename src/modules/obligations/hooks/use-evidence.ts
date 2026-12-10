import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '@/modules/common/api/errors'
import { filesApi } from '@/modules/common/api/files'
import { useObligationDocuments } from '../api/queries'
import type { ObligationDetail } from '../model/types'

/** One evidence file; `key` = the file id (new draft) or the document id (attached). */
export interface Evidence {
  key: string
  fileId: string
  name: string
}

/**
 * ຫຼັກຖານປະກອບ. A new draft keeps the uploaded files here and sends their ids on create;
 * an existing one attaches / removes them on the server straight away.
 */
export function useEvidence(o?: ObligationDetail) {
  const { t } = useTranslation()
  const docs = useObligationDocuments(o?.id ?? '')
  const [local, setLocal] = useState<Evidence[]>([])
  const [uploading, setUploading] = useState(false)
  const items: Evidence[] = o
    ? o.documents.map((d) => ({
        key: d.id,
        fileId: d.file_id,
        name: d.title ?? d.filename ?? d.id,
      }))
    : local

  async function add(files: File[]) {
    setUploading(true)
    try {
      for (const file of files) {
        const up = await filesApi.upload(file)
        const fileId = String(up.id)
        if (o) await docs.add.mutateAsync({ file_id: fileId, title: file.name })
        else
          setLocal((cur) => [...cur, { key: fileId, fileId, name: file.name }])
      }
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    } finally {
      setUploading(false)
    }
  }

  function remove(key: string) {
    if (!o) return setLocal((cur) => cur.filter((e) => e.key !== key))
    docs.remove.mutate(key, {
      onError: (e) => toast.error(errorText(e, t('modules.common.loadError'))),
    })
  }

  return { items, add, remove, uploading }
}
