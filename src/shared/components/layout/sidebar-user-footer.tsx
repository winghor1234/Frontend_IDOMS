import { useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  ChevronsUpDown,
  CircleUserRound,
  LogOut,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { authService } from '@/core/auth/auth-service'
import { authStore } from '@/core/auth/auth-store'
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/shared/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/shared/components/ui/sidebar'
import { userLabel, usernameHandle } from '@/shared/lib/user-label'

/** First letter of the display name — name, then username, then email. */
function initialOf(label: string) {
  return (label || '?').charAt(0).toUpperCase()
}

/**
 * The signed-in identity, pinned to the bottom of the sidebar.
 *
 * This replaces the "My Account" nav row: an account link reads as part of the
 * navigation list when it sits among the other pages, but as an obvious
 * account affordance when it sits under the person's own name and avatar. The
 * menu mirrors the topbar user menu so either entry point works.
 */
export function SidebarUserFooter() {
  const { t } = useTranslation()
  const user = authStore((s) => s.user)
  const organization = authStore((s) => s.organization)
  const role = authStore((s) => s.role)
  const { state, isMobile } = useSidebar()
  const collapsed = state === 'collapsed' && !isMobile
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const handleLogout = async () => {
    try {
      await authService.logout()
    } finally {
      // Navigate BEFORE clearing — see topbar.tsx. `clear()` refetches every mounted
      // observer with tokens that are already gone, and those 401s hard-navigate.
      await navigate({ to: '/login', replace: true })
      queryClient.clear()
    }
  }

  // A username-only account has no email, so never assume one.
  const displayName = userLabel(user)
  // The role the member actually holds, straight from `/me`. Rendered RAW, like every
  // other role-name site in this app (role-columns, user-columns, ChangeRoleDialog):
  // seeded system role names are English proper nouns by decision, and deriving an i18n
  // key from the name breaks the moment one contains punctuation ("Team lead / Deputy").
  // Null until `/me` lands — fall back to the org name rather than an empty line.
  const secondary = role?.name ?? organization?.name ?? user?.email ?? ''

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size={collapsed ? 'default' : 'lg'}
              tooltip={collapsed ? displayName : undefined}
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="size-6 shrink-0 rounded-md">
                {user?.avatar_url ? (
                  <AvatarImage src={user.avatar_url} alt="" />
                ) : null}
                <AvatarFallback className="rounded-md bg-sidebar-accent text-[11px] text-sidebar-accent-foreground">
                  {initialOf(displayName)}
                </AvatarFallback>
              </Avatar>
              <div className="grid min-w-0 flex-1 text-left leading-tight">
                <span className="truncate font-medium text-sm">
                  {displayName}
                </span>
                <span className="truncate text-sidebar-foreground/60 text-xs">
                  {secondary}
                </span>
              </div>
              <ChevronsUpDown className="ml-auto size-4 opacity-60" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            side={collapsed ? 'right' : 'top'}
            sideOffset={8}
            className="w-56"
          >
            <DropdownMenuLabel className="font-normal">
              <div className="grid gap-0.5">
                <span className="truncate font-medium text-sm">
                  {displayName}
                </span>
                <span className="truncate text-muted-foreground text-xs">
                  {user?.email ?? usernameHandle(user?.username)}
                </span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/platform/me" search={{ tab: 'profile' }}>
                <CircleUserRound className="mr-2 size-4" />
                {t('sidebar.account.profile')}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/platform/me" search={{ tab: 'preferences' }}>
                <SlidersHorizontal className="mr-2 size-4" />
                {t('sidebar.account.preferences')}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/platform/me" search={{ tab: 'security' }}>
                <ShieldCheck className="mr-2 size-4" />
                {t('sidebar.account.security')}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout}>
              <LogOut className="mr-2 size-4" />
              {t('sidebar.account.logout')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
