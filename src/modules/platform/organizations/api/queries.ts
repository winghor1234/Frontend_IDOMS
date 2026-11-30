import { useQuery } from '@tanstack/react-query'

import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { queryKeys } from '@/core/api/query-keys'

export interface PlatformOrganization {
  id: string
  name: string
  slug: string | null
  logo_url: string | null
  brand_color: string | null
  timezone: string
  locale: string
  currency_code: string
  vat_rate_bps: number
  prices_include_vat: boolean
  business_legal_name: string | null
  vat_id: string | null
  billing_email: string | null
  billing_address: string | null
  support_tier: string | null
  status: string | null
  created_at: string
}

export function usePlatformOrganizationQuery() {
  return useQuery<PlatformOrganization>({
    queryKey: queryKeys.organizations(),
    queryFn: () =>
      apiClient.get<PlatformOrganization>(endpoints.organizations.current),
  })
}
