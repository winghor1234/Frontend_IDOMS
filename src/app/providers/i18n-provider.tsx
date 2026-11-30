// All i18n registration — core init() then every module bundle in order — lives
// in register-all, so the app and the i18n golden-master test share one source
// of truth and can never drift.
import '@/core/i18n/register-all'
import type { ReactNode } from 'react'
import { I18nextProvider } from 'react-i18next'
import { initFontPreloader } from '@/core/i18n/font-preloader'
import i18n from '@/core/i18n/index'

initFontPreloader()

export function I18nProvider({ children }: { children: ReactNode }) {
  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>
}
