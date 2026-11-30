import type { ReactNode } from 'react'

import { BrandMark } from '@/shared/components/brand/brand-mark'

/**
 * The guest layout already centres and pads; this only narrows the column and
 * puts the brand above the card so the page reads as part of NAFRI rather
 * than a stray form.
 *
 * Shared by every credential page that arrives from an emailed link
 * (accept-invite, reset-password) so they are visually indistinguishable.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-6">
      <div className="flex items-center gap-3">
        <BrandMark className="size-10 shadow-lg shadow-primary/20" />
        <span className="text-lg font-bold tracking-tight">NAFRI</span>
      </div>
      {children}
    </div>
  )
}
