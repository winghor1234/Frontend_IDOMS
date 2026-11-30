import { useMutation, useQueryClient } from '@tanstack/react-query'
import * as React from 'react'

import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { queryKeys } from '@/core/api/query-keys'
import { invalidateEntitlements } from '@/shared/entitlements/invalidate-entitlements'
import type { ImportResult } from '@/shared/import'

import type { ImportUserPayloadRow } from '../import/rows'

/**
 * One row's dry-run verdict.
 *
 * `field`, `code` and `detail` are what let the review grid put the rejection under the input it
 * names, in the operator's language, and notice when an edit has made it stale. All optional — a
 * rejection without them still renders its English `message` in the row banner.
 *
 * `status: 'UPDATE'` means the email already belongs to a live member: the row will change that
 * person (blank cells keep what is stored) and `detail.matched_name` says who.
 */
export interface UserImportPreviewRow {
  row_number: number
  status: 'CREATE' | 'UPDATE' | 'ERROR'
  message?: string
  field?: string
  code?: string
  detail?: Record<string, string | null>
}

export interface UserImportPreview {
  rows: UserImportPreviewRow[]
  summary: {
    total: number
    create_count: number
    /** Rows whose email is already a member — updated, never re-invited, and using no seat. */
    update_count: number
    error_count: number
  }
}

/**
 * Ask the server what the whole file would do. Read-only; never blocks the import if it fails.
 *
 * The only thing that knows whether a role or branch name resolves in this org, whether an address
 * is already a member, and how many user seats are left.
 */
export function useUserImportPreview() {
  return useMutation({
    mutationFn: async (
      rows: ImportUserPayloadRow[]
    ): Promise<UserImportPreview> => {
      const res = await apiClient.post<{ data: UserImportPreview }>(
        endpoints.users.importPreview,
        { rows }
      )
      return res.data
    },
  })
}

/**
 * Commit ONE chunk.
 *
 * Deliberately does NOT invalidate: a 300-row import is twelve chunks, and invalidating in
 * `onSuccess` would refetch the users list sitting behind this page twelve times. The page hook
 * calls {@link useInvalidateUsersAfterImport} once, after the last chunk.
 */
export function useUserImportCommitChunk() {
  return useMutation({
    mutationFn: async ({
      rows,
      rowOffset,
      sendInvites,
    }: {
      rows: ImportUserPayloadRow[]
      rowOffset: number
      sendInvites: boolean
    }): Promise<ImportResult> => {
      const res = await apiClient.post<{ data: ImportResult }>(
        endpoints.users.import,
        {
          rows,
          row_offset: rowOffset,
          send_invites: sendInvites,
        }
      )
      return res.data
    },
  })
}

/**
 * Refresh the users cache once, after the whole import has finished.
 *
 * Entitlements go with it, for the same reason every write in `mutations.ts` refreshes them: each
 * imported member spends a user seat the moment it is created — sending the invitation or not makes
 * no difference — and `usage.max_users` rides on the `/me` payload, which nothing else refreshes.
 */
export function useInvalidateUsersAfterImport(orgId: string | undefined) {
  const queryClient = useQueryClient()
  return React.useCallback(() => {
    if (orgId)
      queryClient.invalidateQueries({ queryKey: queryKeys.users(orgId) })
    invalidateEntitlements(queryClient)
  }, [queryClient, orgId])
}
