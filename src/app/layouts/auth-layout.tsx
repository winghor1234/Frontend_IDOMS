import type { ReactNode } from 'react'
import { GuestLanguageSwitcher } from '@/shared/components/layout/guest-language-switcher'

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-auth-canvas px-4 py-8 sm:px-6 lg:px-8">
      <div className="absolute top-4 right-4 z-20 sm:top-6 sm:right-6">
        <GuestLanguageSwitcher />
      </div>
      <div className="relative z-10 w-full max-w-6xl">{children}</div>
    </div>
  )
}
