import { PERMISSIONS } from '@/core/constants/permissions'
import {
  optionsFromMap,
  textCell,
  tokenOptions,
} from '@/shared/export/sheet/cells'
import { defineExportSheet } from '@/shared/export/sheet/export-sheet'
import { offsetLoader } from '@/shared/export/sheet/load'
import {
  allOf,
  matchesBool,
  matchesMulti,
  readBool,
  readMulti,
} from '@/shared/filters'

import { usersApi } from '../api/client'
import type { PlatformMember } from '../api/types'
import { USER_TEMPLATE_SPEC } from '../import/template'
import type { DisplayStatus } from '../model/status-meta'
import { memberDisplayStatus, STATUS_VARIANT } from '../model/status-meta'

/**
 * The Users sheet of the export workbook.
 *
 * Columns come from the user importer's template by reference. The importer upserts on email, so
 * this file is a true round trip: unedited, every row comes back as
 * an UPDATE that writes nothing; edited, it changes the member it names. It also re-imports into a
 * DIFFERENT org as invitations.
 */

/** Every state the Users page can badge, including the client-derived `EXPIRED`. */
const STATUS_VALUES = Object.keys(STATUS_VARIANT) as DisplayStatus[]

export const USERS_EXPORT = defineExportSheet<PlatformMember>({
  id: 'Users',
  permission: PERMISSIONS.USERS_READ,
  // The import template's own columns — one array, two readers, so they cannot drift.
  columns: USER_TEMPLATE_SPEC.columns ?? [],
  // `/users` is a platform route: offset-based, unenveloped, and capped at 100 a page.
  fetchAll: offsetLoader((params, options) => usersApi.list(params, options)),
  dateOf: (row, target) =>
    target === 'created_at' ? row.created_at : row.updated_at,

  toCells: (row) => ({
    email: textCell(row.email),
    name: textCell(row.name),
    // Names, never ids — the importer resolves the role by name.
    role: textCell(row.role?.name),
    staff_id: textCell(row.staff_id),
    staff_title: textCell(row.staff_title),
    staff_note: textCell(row.staff_note),
    barcode: textCell(row.barcode),
  }),

  filters: {
    fields: [
      {
        kind: 'multiselect',
        key: 'role',
        label: 'exportData.fields.role',
        // Only roles somebody actually holds. There is no role lookup on `ExportLookups`, and a
        // picker listing every defined role would offer rows that can never match.
        options: ({ rows }) => {
          const roles = new Map<string, string>()
          for (const row of rows) {
            if (row.role) roles.set(row.role.id, row.role.name)
          }
          return optionsFromMap(roles)
        },
      },
      {
        kind: 'multiselect',
        key: 'status',
        label: 'exportData.fields.status',
        // The same labels the Users page badges with, so the picker and the list agree.
        options: ({ t }) =>
          tokenOptions(STATUS_VALUES, t, (token) =>
            token === 'EXPIRED'
              ? 'users.status.inviteExpired'
              : `users.status.${token.toLowerCase()}`
          ),
      },
      {
        kind: 'boolean',
        key: 'is_owner',
        label: 'exportData.fields.owner',
        trueLabel: 'exportData.values.owner',
        falseLabel: 'exportData.values.member',
      },
      {
        kind: 'boolean',
        key: 'mfa_enabled',
        label: 'exportData.fields.mfa',
        trueLabel: 'exportData.values.mfaOn',
        falseLabel: 'exportData.values.mfaOff',
      },
    ],
    predicate: (row, values) =>
      allOf(
        matchesMulti(readMulti(values, 'role'), row.role?.id),
        matchesMulti(readMulti(values, 'status'), memberDisplayStatus(row)),
        matchesBool(readBool(values, 'is_owner'), row.is_owner),
        matchesBool(readBool(values, 'mfa_enabled'), row.mfa_enabled)
      ),
  },
})
