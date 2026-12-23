import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { filesApi } from '@/modules/common/api/files'

export interface Slip {
  id: string
  name: string
  size: number
}

/** One uploaded proof of payment (record form, resend after "ຂໍຫຼັກຖານເພີ່ມ"). */
export function useSlip() {
  const { t } = useTranslation()
  const [slip, setSlip] = useState<Slip | null>(null)
  const [uploading, setUploading] = useState(false)

  async function pick(files: File[]) {
    const file = files[0]
    if (!file) return
    setUploading(true)
    try {
      const up = await filesApi.upload(file)
      setSlip({ id: String(up.id), name: file.name, size: file.size })
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    } finally {
      setUploading(false)
    }
  }

  return { slip, uploading, pick, clear: () => setSlip(null) }
}
