import type { ComponentType } from 'react'
import { PERMISSIONS } from '@/core/constants/permissions'
import { BranchesNoAccess } from '@/modules/branches/components/branches-no-access'
import { GeoNoAccess } from '@/modules/geo/components/geo-no-access'
import { RolesNoAccess } from '@/modules/roles/components/roles-no-access'
import { UsersNoAccess } from '@/modules/users/components/users-no-access'

/**
 * Route path → required permission, enforced by `RoutePermissionGate`.
 *
 * The gate does a longest-prefix match, so a more specific path wins over its parent —
 * `/platform/users/import` is checked against `platform.users.invite` rather than inheriting
 * `platform.users.read`.
 *
 * When no key matches, the gate renders children unguarded. That is why every gated page needs an
 * entry: without one a deep link bypasses both the sidebar gate and the in-page button gates,
 * leaving the API as the sole enforcement point. The failure mode is a fully-rendered form that
 * 403s on submit.
 *
 * Codes here mirror the `permission` field on the matching `sidebar-config` entry; the two must
 * agree, or a user sees a nav link that leads to a refusal (`nav-permission-parity.test.ts`).
 */
export const routePermissions: Record<string, string> = {
  // ── Platform ──────────────────────────────────────────────────────────────
  // Admin-only like the design; every role still reads members through the API (pickers).
  '/platform/users': PERMISSIONS.USERS_MANAGE,
  // Longest-prefix wins, so this is stricter than its parent on purpose: the page's whole
  // purpose is to create members, and `platform.users.read` would let someone who cannot
  // invite reach a wizard that 403s on commit. Matches the guard on the two backend routes.
  '/platform/users/import': PERMISSIONS.USERS_INVITE,
  // Admin-only like the design; the users pages still read roles through the API with ROLES_READ.
  '/platform/roles': PERMISSIONS.ROLES_MANAGE,
  // The merged Settings page (organization identity, regional defaults, tax & billing details,
  // account facts, language) — every section PATCHes through `platform.organizations.manage`,
  // the same gate `/api/v1/organizations/me` and the whole `/api/v1/languages` router enforce.
  '/platform/settings': PERMISSIONS.ORGS_MANAGE,
  '/platform/audit-logs': PERMISSIONS.AUDIT_READ,
  // Legacy redirect targets for the old standalone Organization and Language pages — same
  // permission as the merged Settings page above.
  '/platform/organization': PERMISSIONS.ORGS_MANAGE,
  '/platform/languages': PERMISSIONS.ORGS_MANAGE,

  // ── Org-wide tools ────────────────────────────────────────────────────────
  '/activity': PERMISSIONS.ACTIVITY_READ,
  // The Trash Center. Per-resource trash pages (`/currencies/trash`, `/platform/roles/trash`)
  // deliberately have NO entry of their own: longest-prefix matching gives them the owning
  // page's code, which is the right floor — you should not reach a resource's trash without
  // access to the resource. The `modules.restore` check on top of that lives in each route's
  // own PermissionGate.
  '/trash': PERMISSIONS.RESTORE,
  '/projects': PERMISSIONS.PROJECTS_READ,
  '/projects/register': PERMISSIONS.PROJECTS_MANAGE,
  '/approvals': PERMISSIONS.APPROVALS_READ,
  // Everyone with the queue reads the workflows; editing needs approvals.workflow.manage.
  '/approval-workflows': PERMISSIONS.APPROVALS_READ,
  '/obligations': PERMISSIONS.OBLIGATIONS_READ,
  '/obligations/new': PERMISSIONS.OBLIGATIONS_MANAGE,
  '/periods': PERMISSIONS.OBLIGATIONS_READ,
  '/periods/new': PERMISSIONS.PERIODS_MANAGE,
  '/extensions': PERMISSIONS.OBLIGATIONS_READ,
  '/extensions/new': PERMISSIONS.OBLIGATIONS_MANAGE,
  '/finance': PERMISSIONS.PAYMENTS_READ,
  '/certificates': PERMISSIONS.CERTIFICATES_READ,
  '/reports': PERMISSIONS.REPORTS_READ,
  // ການແຈ້ງເຕືອນ: everyone reads (read-only banners); sending and the template editor are gated.
  '/messaging': PERMISSIONS.MESSAGING_READ,
  '/messaging/new': PERMISSIONS.MESSAGING_SEND,
  '/messaging/templates/new': PERMISSIONS.MESSAGING_MANAGE,
  // ນຳເຂົ້າ Excel: tracking, finance and admin (each type also checks its own permission).
  '/imports': PERMISSIONS.IMPORTS_RUN,
  '/geo': PERMISSIONS.GEO_MANAGE,
  '/branches': PERMISSIONS.BRANCHES_MANAGE,
}

/** Route path → the page's own "no access" view, shown by the gate instead of the generic one. */
export const routeNoAccess: Record<string, ComponentType> = {
  '/geo': GeoNoAccess,
  '/branches': BranchesNoAccess,
  '/platform/roles': RolesNoAccess,
  '/platform/users': UsersNoAccess,
}
