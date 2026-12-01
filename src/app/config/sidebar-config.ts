import { PERMISSIONS } from '@/core/constants/permissions'
import { ROUTES } from '@/core/constants/routes'

export interface NavLink {
  /** i18n key (e.g. `sidebar.platform.users`). Passed through `t()` by the consumer. */
  label: string
  path: string
  icon?: string
  matchExact?: boolean
  /**
   * Sub-paths that belong to ANOTHER link: this one is not active while the route is under
   * any of them. Prefix matching would otherwise light two rows.
   */
  excludePaths?: readonly string[]
  /**
   * Permission code gating this link. When set, the link (and any group left empty by it) is
   * hidden from users who lack the permission. Omit to always show it.
   *
   * Must equal the code the destination's `routePermissions` entry names, or a user sees a
   * link that leads to a refusal — `nav-permission-parity.test.ts` holds the two together.
   */
  permission?: string
}

export interface NavGroup {
  /**
   * Stable, translation-independent identifier. The sidebar persists each group's open/closed
   * state under this id, so it must never change with the label or the active language.
   */
  id: string
  /** i18n key (e.g. `sidebar.group.workspace`). */
  label: string
  icon?: string
  /** Groups start open; set false for long, rarely-browsed ones. */
  defaultOpen?: boolean
  /** No header: the links render as a plain list (the main menu). */
  flat?: boolean
  items: readonly NavLink[]
}

/**
 * The sidebar, in display order. `useNavSections()` filters it by the signed-in user's
 * permissions; the ⌘K palette's "Go to" list reads the same filtered result, so the two can
 * never disagree about which pages exist.
 *
 * "My account" and Notifications are deliberately not here: the account menu in the sidebar
 * footer and the bell in the top bar own them, next to the identity they belong to.
 */
export const navGroups: readonly NavGroup[] = [
  // ລະບົບຕິດຕາມພັນທະ — the prototype's main menu, same order, no header (flat).
  {
    id: 'inspection',
    label: 'sidebar.group.inspection',
    icon: 'ClipboardList',
    defaultOpen: true,
    flat: true,
    items: [
      {
        label: 'sidebar.moduleNav.overview',
        path: ROUTES.DASHBOARD,
        icon: 'LayoutDashboard',
        matchExact: true,
      },
      {
        label: 'sidebar.moduleNav.projects',
        path: ROUTES.PROJECTS,
        icon: 'ClipboardList',
        permission: PERMISSIONS.PROJECTS_READ,
      },
      {
        label: 'sidebar.moduleNav.obligations',
        path: ROUTES.OBLIGATIONS,
        icon: 'FileText',
        permission: PERMISSIONS.OBLIGATIONS_READ,
      },
      {
        label: 'sidebar.moduleNav.approvals',
        path: ROUTES.APPROVALS,
        icon: 'ClipboardCheck',
        permission: PERMISSIONS.APPROVALS_READ,
      },
      {
        label: 'sidebar.moduleNav.finance',
        path: ROUTES.FINANCE,
        icon: 'HandCoins',
        permission: PERMISSIONS.PAYMENTS_READ,
      },
      {
        label: 'sidebar.moduleNav.certificates',
        path: ROUTES.CERTIFICATES,
        icon: 'BadgeCheck',
        permission: PERMISSIONS.CERTIFICATES_READ,
      },
      {
        label: 'sidebar.moduleNav.reports',
        path: ROUTES.REPORTS,
        icon: 'BarChart3',
        permission: PERMISSIONS.REPORTS_READ,
      },
    ],
  },
]
