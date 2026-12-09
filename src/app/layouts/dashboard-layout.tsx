import type { ReactNode } from 'react'
import { AppSidebar } from '@/shared/components/layout/sidebar'
import { Topbar } from '@/shared/components/layout/topbar'
import { SidebarInset, SidebarProvider } from '@/shared/components/ui/sidebar'
import { PaletteHost } from '@/shared/search'

export function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex h-svh min-h-0 flex-col overflow-hidden">
        <Topbar />
        {/* `scrollbar-gutter: stable` keeps the scrollbar's space reserved, so the page does
            not jump sideways when content grows or shrinks past the viewport height.
            `bg-muted`: the redesign's grey page (#F6F7F9) behind white, flat cards. */}
        <div
          id="app-scroll"
          className="flex-1 overflow-y-auto bg-muted p-6 [scrollbar-gutter:stable]"
        >
          {children}
        </div>
      </SidebarInset>
      <PaletteHost />
    </SidebarProvider>
  )
}
