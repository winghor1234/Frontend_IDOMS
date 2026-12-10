import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '../api/errors'
import { filesApi } from '../api/files'

/** Open an uploaded file in a new tab (its URL is signed, so it is fetched first). */
export function useOpenFile() {
  const { t } = useTranslation()
  return async (fileId: string) => {
    try {
      const f = await filesApi.get(fileId)
      if (f.url) window.open(f.url, '_blank', 'noopener')
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }
}
