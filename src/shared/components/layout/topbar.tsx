import { useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { LogOut, ShieldCheck, SlidersHorizontal, User } from 'lucide-react'
import { authService } from '@/core/auth/auth-service'
import { authStore } from '@/core/auth/auth-store'
import { ThemeToggle } from '@/core/theme/theme-toggle'
import { LanguageSwitcher } from '@/shared/components/layout/language-switcher'
import { NotificationsPopover } from '@/shared/components/layout/notifications-popover'
import { Button } from '@/shared/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, } from '@/shared/components/ui/dropdown-menu'
import { SidebarTrigger } from '@/shared/components/ui/sidebar'
import { userLabel } from '@/shared/lib/user-label'
import { SearchTrigger } from '@/shared/search'
import { useTranslation } from 'react-i18next'

export function Topbar() {
  const user = authStore((s) => s.user)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  // const text = t(label, { defaultValue: label})

  const handleLogout = async () => {
    try {
      await authService.logout()
    } finally {
      // Navigate BEFORE clearing. `clear()` makes every mounted observer refetch
      // immediately, and the tokens are already gone by then — those stragglers 401 and
      // drag the app into a hard `location.assign('/login')` on the way out.
      await navigate({ to: '/login', replace: true })
      queryClient.clear()
    }
  }
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b bg-background px-4">
      <div className="flex items-center gap-2">
        <SidebarTrigger />
        <SearchTrigger />
      </div>
      <div className="flex items-center gap-2">
        <LanguageSwitcher />
        <ThemeToggle />
        <NotificationsPopover />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="User menu">
              <User className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{userLabel(user)}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/platform/me" search={{ tab: 'profile' }}>
                <User className="mr-2 h-4 w-4" />
                {t('sidebar.account.profile')}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/platform/me" search={{ tab: 'preferences' }}>
                <SlidersHorizontal className="mr-2 h-4 w-4" />
                {t('sidebar.account.preferences')}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/platform/me" search={{ tab: 'security' }}>
                <ShieldCheck className="mr-2 h-4 w-4" />
                {t('sidebar.account.security')}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              {t('sidebar.account.logout')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
