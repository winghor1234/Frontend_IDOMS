import { usePlatformOrganizationQuery } from '@/modules/platform/organizations/api/queries'
import { SettingsSectionBody } from '@/modules/platform/organizations/components/settings/settings-section-body'
import type { SettingsSectionId } from '@/modules/platform/organizations/settings/sections'

/**
 * The `/platform/settings/$section` leaf, rendered through the layout's `<Outlet/>`. Reads
 * `org` back out of the React Query cache rather than taking it as a prop — the parent
 * layout already populated that cache entry before it ever renders the outlet (it gates on
 * `isLoading || !org`), so this is a cache hit, not a second network request. The `!org`
 * guard below is defensive only; it should not be reachable in practice.
 */
export function SettingsSectionPage({
  section,
}: {
  section: SettingsSectionId
}) {
  const { data: org } = usePlatformOrganizationQuery()
  if (!org) return null
  return <SettingsSectionBody section={section} org={org} />
}
