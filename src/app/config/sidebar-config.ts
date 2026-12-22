import { PERMISSIONS } from '@/core/constants/permissions'
import { ROUTES } from '@/core/constants/routes'
import type { Persona } from '@/modules/common/model/persona'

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
  /**
   * Design `Sidebar`: the personas whose WORK includes this page (`personaOf`). Others don't see
   * the link even when they may read the page; the `admin` persona sees every permitted link.
   * Omit = every persona; `[]` = administrators only.
   */
  personas?: readonly Persona[]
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
  // ລະບົບຕິດຕາມພັນທະ — the UX/UI redesign's menu groups (Doc_IA), limited to the pages that
  // exist. Group headers carry no icon, as in the design.
  {
    id: 'overview',
    label: 'sidebar.group.overview',
    items: [
      {
        label: 'sidebar.moduleNav.overview',
        path: ROUTES.DASHBOARD,
        icon: 'LayoutDashboard',
        matchExact: true,
      },
      {
        label: 'sidebar.moduleNav.myTasks',
        path: ROUTES.DASHBOARD_TASKS,
        personas: ['officer', 'approver', 'finance', 'auditor', 'complaint'],
        icon: 'Inbox',
      },
    ],
  },
  {
    id: 'business',
    label: 'sidebar.group.business',
    items: [
      {
        label: 'sidebar.moduleNav.projects',
        path: ROUTES.PROJECTS,
        icon: 'Building2',
        permission: PERMISSIONS.PROJECTS_READ,
        excludePaths: [ROUTES.PROJECTS_REGISTER],
      },
      {
        label: 'sidebar.moduleNav.register',
        path: ROUTES.PROJECTS_REGISTER,
        personas: ['officer'],
        icon: 'PlusCircle',
        permission: PERMISSIONS.PROJECTS_MANAGE,
      },
    ],
  },
  {
    id: 'obligations',
    label: 'sidebar.group.obligations',
    items: [
      {
        label: 'sidebar.moduleNav.obligations',
        path: ROUTES.OBLIGATIONS,
        personas: ['officer', 'approver', 'finance', 'auditor', 'exec'],
        icon: 'FileText',
        permission: PERMISSIONS.OBLIGATIONS_READ,
        excludePaths: [ROUTES.OBLIGATIONS_TRACK],
      },
      {
        label: 'sidebar.moduleNav.track',
        path: ROUTES.OBLIGATIONS_TRACK,
        personas: ['officer', 'approver'],
        icon: 'Megaphone',
        permission: PERMISSIONS.OBLIGATIONS_READ,
      },
      {
        label: 'sidebar.moduleNav.periods',
        path: ROUTES.PERIODS,
        personas: ['officer', 'approver', 'finance'],
        icon: 'CalendarDays',
        permission: PERMISSIONS.OBLIGATIONS_READ,
      },
      {
        label: 'sidebar.moduleNav.extensions',
        path: ROUTES.EXTENSIONS,
        personas: ['officer', 'approver'],
        icon: 'History',
        permission: PERMISSIONS.OBLIGATIONS_READ,
      },
    ],
  },
  {
    id: 'approvals',
    label: 'sidebar.group.approvals',
    items: [
      {
        label: 'sidebar.moduleNav.approvals',
        path: ROUTES.APPROVALS,
        personas: ['approver'],
        icon: 'ClipboardCheck',
        excludePaths: [ROUTES.APPROVALS_HISTORY],
        permission: PERMISSIONS.APPROVALS_READ,
      },
      {
        label: 'sidebar.moduleNav.approvalsHistory',
        path: ROUTES.APPROVALS_HISTORY,
        personas: ['officer', 'approver'],
        icon: 'History',
        permission: PERMISSIONS.APPROVALS_READ,
      },
    ],
  },
  {
    id: 'complaints',
    label: 'sidebar.group.complaints',
    items: [
      {
        label: 'sidebar.moduleNav.complaints',
        path: ROUTES.COMPLAINTS,
        personas: ['officer', 'approver', 'auditor', 'complaint', 'exec'],
        icon: 'Megaphone',
        matchExact: true,
        permission: PERMISSIONS.COMPLAINTS_READ,
      },
      {
        label: 'sidebar.moduleNav.complaintsList',
        path: ROUTES.COMPLAINTS_LIST,
        personas: ['officer', 'approver', 'auditor', 'complaint', 'exec'],
        icon: 'MessageCircle',
        permission: PERMISSIONS.COMPLAINTS_READ,
      },
      {
        label: 'sidebar.moduleNav.complaintsReport',
        path: ROUTES.COMPLAINTS_REPORT,
        personas: ['officer', 'approver', 'auditor', 'complaint', 'exec'],
        icon: 'BarChart3',
        permission: PERMISSIONS.COMPLAINTS_READ,
      },
    ],
  },
  {
    id: 'messaging',
    label: 'sidebar.group.messaging',
    items: [
      {
        label: 'sidebar.moduleNav.messaging',
        path: ROUTES.MESSAGING,
        personas: ['officer', 'complaint'],
        icon: 'Bell',
        matchExact: true,
        permission: PERMISSIONS.MESSAGING_READ,
      },
      {
        label: 'sidebar.moduleNav.messagingHistory',
        path: ROUTES.MESSAGING_HISTORY,
        personas: ['officer', 'complaint'],
        icon: 'Send',
        permission: PERMISSIONS.MESSAGING_READ,
      },
      {
        label: 'sidebar.moduleNav.messagingTemplates',
        path: ROUTES.MESSAGING_TEMPLATES,
        personas: ['officer'],
        icon: 'FileText',
        permission: PERMISSIONS.MESSAGING_READ,
      },
      {
        label: 'sidebar.moduleNav.messagingSettings',
        path: ROUTES.MESSAGING_SETTINGS,
        personas: [],
        icon: 'Settings',
        permission: PERMISSIONS.MESSAGING_READ,
      },
    ],
  },
  {
    id: 'imports',
    label: 'sidebar.group.imports',
    items: [
      {
        label: 'sidebar.moduleNav.imports',
        path: ROUTES.IMPORTS,
        personas: ['officer', 'finance'],
        icon: 'Upload',
        matchExact: true,
        permission: PERMISSIONS.IMPORTS_RUN,
      },
      {
        label: 'sidebar.moduleNav.importsHistory',
        path: ROUTES.IMPORTS_HISTORY,
        personas: ['officer', 'finance'],
        icon: 'History',
        permission: PERMISSIONS.IMPORTS_RUN,
      },
    ],
  },
  {
    id: 'finance',
    label: 'sidebar.group.finance',
    items: [
      {
        label: 'sidebar.moduleNav.finance',
        path: ROUTES.FINANCE,
        personas: ['approver', 'finance', 'exec'],
        icon: 'HandCoins',
        permission: PERMISSIONS.PAYMENTS_READ,
        matchExact: true,
      },
      {
        label: 'sidebar.moduleNav.payments',
        path: ROUTES.FINANCE_PAYMENTS,
        personas: ['finance'],
        icon: 'CreditCard',
        permission: PERMISSIONS.PAYMENTS_READ,
      },
      {
        label: 'sidebar.moduleNav.receipts',
        path: ROUTES.FINANCE_RECEIPTS,
        personas: ['finance'],
        icon: 'ReceiptText',
        permission: PERMISSIONS.PAYMENTS_READ,
      },
      {
        label: 'sidebar.moduleNav.certificates',
        path: ROUTES.CERTIFICATES,
        personas: ['approver', 'finance'],
        icon: 'BadgeCheck',
        permission: PERMISSIONS.CERTIFICATES_READ,
      },
    ],
  },
  {
    id: 'audits',
    label: 'sidebar.group.audits',
    items: [
      {
        label: 'sidebar.moduleNav.audits',
        path: ROUTES.AUDITS,
        personas: ['approver', 'auditor', 'exec'],
        icon: 'ShieldCheck',
        matchExact: true,
        permission: PERMISSIONS.AUDITS_READ,
      },
      {
        label: 'sidebar.moduleNav.auditsList',
        path: ROUTES.AUDITS_LIST,
        personas: ['approver', 'auditor', 'exec'],
        icon: 'ClipboardList',
        permission: PERMISSIONS.AUDITS_READ,
      },
      {
        label: 'sidebar.moduleNav.auditsCriteria',
        path: ROUTES.AUDITS_CRITERIA,
        personas: ['auditor'],
        icon: 'ClipboardCheck',
        permission: PERMISSIONS.AUDITS_READ,
      },
    ],
  },
  // {
  //   id: 'complaints',
  //   label: 'sidebar.group.complaints',
  //   items: [
  //     {
  //       label: 'sidebar.moduleNav.complaints',
  //       path: ROUTES.COMPLAINTS,
  //       personas: ['officer', 'approver', 'auditor', 'complaint', 'exec'],
  //       icon: 'Megaphone',
  //       matchExact: true,
  //       permission: PERMISSIONS.COMPLAINTS_READ,
  //     },
  //     {
  //       label: 'sidebar.moduleNav.complaintsList',
  //       path: ROUTES.COMPLAINTS_LIST,
  //       personas: ['officer', 'approver', 'auditor', 'complaint', 'exec'],
  //       icon: 'MessageCircle',
  //       permission: PERMISSIONS.COMPLAINTS_READ,
  //     },
  //     {
  //       label: 'sidebar.moduleNav.complaintsReport',
  //       path: ROUTES.COMPLAINTS_REPORT,
  //       personas: ['officer', 'approver', 'auditor', 'complaint', 'exec'],
  //       icon: 'BarChart3',
  //       permission: PERMISSIONS.COMPLAINTS_READ,
  //     },
  //   ],
  // },
  {
    id: 'reports',
    label: 'sidebar.group.reports',
    items: [
      {
        label: 'sidebar.moduleNav.reports',
        path: ROUTES.REPORTS,
        icon: 'BarChart3',
        matchExact: true,
        permission: PERMISSIONS.REPORTS_READ,
      },
      {
        label: 'sidebar.moduleNav.reportsView',
        path: ROUTES.REPORTS_VIEW,
        icon: 'FileText',
        permission: PERMISSIONS.REPORTS_READ,
      },
      {
        label: 'sidebar.moduleNav.reportsExports',
        path: ROUTES.REPORTS_EXPORTS,
        icon: 'History',
        permission: PERMISSIONS.REPORTS_READ,
      },
    ],
  },
  {
    id: 'admin',
    label: 'sidebar.group.admin',
    items: [
      {
        label: 'sidebar.moduleNav.geo',
        path: ROUTES.GEO,
        personas: [],
        icon: 'MapPin',
        permission: PERMISSIONS.GEO_MANAGE,
      },
      {
        label: 'sidebar.moduleNav.branches',
        path: ROUTES.BRANCHES,
        personas: [],
        icon: 'Building2',
        permission: PERMISSIONS.BRANCHES_MANAGE,
      },
      {
        label: 'sidebar.moduleNav.approvalWorkflows',
        path: ROUTES.APPROVAL_WORKFLOWS,
        personas: ['approver'],
        icon: 'SlidersHorizontal',
        permission: PERMISSIONS.APPROVALS_READ,
      },
      {
        label: 'sidebar.moduleNav.users',
        path: ROUTES.USERS,
        personas: [],
        icon: 'Users',
        permission: PERMISSIONS.USERS_MANAGE,
      },
      {
        label: 'sidebar.moduleNav.roles',
        path: ROUTES.ROLES,
        personas: [],
        icon: 'ShieldCheck',
        permission: PERMISSIONS.ROLES_MANAGE,
      },
    ],
  },
]
