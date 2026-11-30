import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

/**
 * Copy text and say so — the module's one clipboard idiom. `navigator.clipboard` is absent
 * outside a secure context and can be denied outright (the embedded preview browser does);
 * either way that is a "could not copy" toast, never an uncaught rejection, and the value stays
 * on screen to select by hand. Resolves to whether the copy happened.
 */
export function useCopy() {
  const { t } = useTranslation()
  return React.useCallback(
    async (text: string, successMessage: string): Promise<boolean> => {
      try {
        await navigator.clipboard.writeText(text)
        toast.success(successMessage)
        return true
      } catch {
        toast.error(t('users.toast.copyFailed'))
        return false
      }
    },
    [t]
  )
}
