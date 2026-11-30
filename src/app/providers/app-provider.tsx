import { RouterProvider } from '@tanstack/react-router'
import { RootErrorBoundary } from '@/app/error/root-error-boundary'
import { router } from '@/app/router/index'
import { NotificationStreamProvider } from '@/modules/realtime/NotificationProvider'
import { AuthProvider } from './auth-provider'
import { I18nProvider } from './i18n-provider'
import { ModalProvider } from './modal-provider'
import { QueryProvider } from './query-provider'
import { ThemeProvider } from './theme-provider'
import { ToastProvider } from './toast-provider'

export function AppProvider() {
  return (
    <I18nProvider>
      <QueryProvider>
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>
              <NotificationStreamProvider>
                <ModalProvider>
                  <RootErrorBoundary>
                    <RouterProvider router={router} />
                  </RootErrorBoundary>
                </ModalProvider>
              </NotificationStreamProvider>
            </ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </QueryProvider>
    </I18nProvider>
  )
}
