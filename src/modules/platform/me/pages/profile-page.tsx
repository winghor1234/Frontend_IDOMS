import { useSearch } from '@tanstack/react-router'
import {
  KeyRound,
  LayoutGrid,
  ShieldCheck,
  SlidersHorizontal,
  User as UserIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { authStore } from '@/core/auth/auth-store'
import { AccountHeader } from '@/modules/platform/me/components/account-header'
import { ApiKeysSection } from '@/modules/platform/me/components/api-keys-section'
import { BiometricSection } from '@/modules/platform/me/components/biometric-section'
import { EmailSection } from '@/modules/platform/me/components/email-section'
import { MfaSection } from '@/modules/platform/me/components/mfa-section'
import { OverviewSection } from '@/modules/platform/me/components/overview-section'
import { PasswordSection } from '@/modules/platform/me/components/password-section'
import { PreferencesSection } from '@/modules/platform/me/components/preferences-section'
import { ProfileSection } from '@/modules/platform/me/components/profile-section'
import { SessionsSection } from '@/modules/platform/me/components/sessions-section'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/shared/components/ui/tabs'

const TABS = ['overview', 'profile', 'preferences', 'security', 'api-keys']

const TAB_META = [
  { value: 'overview', label: 'overview', icon: LayoutGrid },
  { value: 'profile', label: 'profile', icon: UserIcon },
  { value: 'preferences', label: 'preferences', icon: SlidersHorizontal },
  { value: 'security', label: 'security', icon: ShieldCheck },
  { value: 'api-keys', label: 'apiKeys', icon: KeyRound },
] as const

export function ProfilePage() {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.me.tabs' })
  const user = authStore((s) => s.user)
  const search = useSearch({ strict: false }) as { tab?: string }
  const [tab, setTab] = useState(
    search.tab && TABS.includes(search.tab) ? search.tab : 'overview'
  )

  // Deep-links from the topbar dropdown (?tab=…) switch the section live.
  useEffect(() => {
    if (search.tab && TABS.includes(search.tab)) setTab(search.tab)
  }, [search.tab])

  if (!user) return null

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <AccountHeader />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="h-auto flex-wrap justify-start gap-1">
          {TAB_META.map(({ value, label, icon: Icon }) => (
            <TabsTrigger key={value} value={value} className="gap-1.5">
              <Icon className="size-3.5" />
              {k(label)}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <OverviewSection onNavigate={setTab} />
        </TabsContent>

        <TabsContent value="profile" className="mt-4 space-y-4">
          <ProfileSection />
          <EmailSection />
        </TabsContent>

        <TabsContent value="preferences" className="mt-4">
          <PreferencesSection />
        </TabsContent>

        <TabsContent value="security" className="mt-4 space-y-4">
          <MfaSection />
          <BiometricSection />
          <PasswordSection />
          <SessionsSection />
        </TabsContent>

        <TabsContent value="api-keys" className="mt-4">
          <ApiKeysSection />
        </TabsContent>
      </Tabs>
    </div>
  )
}
