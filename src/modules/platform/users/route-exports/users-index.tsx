import { createFileRoute } from '@tanstack/react-router'
import type { UsersListSearchParams } from '@/modules/platform/users/model/types'
import { UsersPage } from '@/modules/platform/users/pages/users-page'
import { restoreListSearch } from '@/shared/table/list-return-search'
import { PAGE_SIZE_OPTIONS } from '@/shared/table/page-size-options'

const STATUSES = ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING'] as const

export const Route = createFileRoute('/_app/platform/users/')({
  search: { middlewares: [restoreListSearch('/platform/users')] },
  validateSearch: (raw: Record<string, unknown>): UsersListSearchParams => {
    const result: UsersListSearchParams = {}
    const page = Number(raw.page)
    if (Number.isFinite(page) && page >= 1) result.page = Math.floor(page)
    const limit = Number(raw.limit)
    if (PAGE_SIZE_OPTIONS.includes(limit)) result.limit = limit
    if (typeof raw.search === 'string' && raw.search.trim())
      result.search = raw.search.trim()
    if (STATUSES.includes(raw.status as (typeof STATUSES)[number])) {
      result.status = raw.status as UsersListSearchParams['status']
    }
    if (typeof raw.role_id === 'string' && raw.role_id.trim())
      result.role_id = raw.role_id.trim()
    return result
  },
  component: UsersPage,
})
