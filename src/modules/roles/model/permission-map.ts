/**
 * How the backend's permission codes are laid out in the design's matrix: area (accordion /
 * band) → resource (row) → action (column). Each code sits in exactly ONE cell; a resource
 * shows only the actions it really has. Codes the map does not know yet fall into the
 * `other` area (see `buildMatrix`), so a new backend code is never hidden.
 */

export const ACTIONS = [
  'view',
  'manage',
  'remove',
  'review',
  'approve',
  'export',
] as const
export type Action = (typeof ACTIONS)[number]

export interface ResourceDef {
  key: string
  cells: Partial<Record<Action, string>>
}

export interface AreaDef {
  key: string
  resources: ResourceDef[]
}

/** Owner-only — the backend refuses to grant them to any role, so they are never offered. */
export const DANGER_CODES = [
  'platform.organization.delete',
  'platform.members.transfer_ownership',
]

export const AREAS: AreaDef[] = [
  {
    key: 'business',
    resources: [
      {
        key: 'projects',
        cells: {
          view: 'projects.read',
          manage: 'projects.manage',
          review: 'projects.review',
          approve: 'projects.approve',
        },
      },
    ],
  },
  {
    key: 'obligations',
    resources: [
      {
        key: 'obligations',
        cells: {
          view: 'obligations.read',
          manage: 'obligations.manage',
          review: 'obligations.review',
          approve: 'obligations.approve',
        },
      },
    ],
  },
  {
    key: 'approvals',
    resources: [{ key: 'queue', cells: { view: 'approvals.read' } }],
  },
  {
    key: 'finance',
    resources: [
      {
        key: 'payments',
        cells: {
          view: 'payments.read',
          manage: 'payments.record',
          approve: 'payments.verify',
        },
      },
      {
        key: 'certificates',
        cells: {
          view: 'certificates.read',
          manage: 'certificates.issue',
          approve: 'certificates.sign',
        },
      },
    ],
  },
  {
    key: 'reports',
    resources: [
      { key: 'collection', cells: { view: 'reports.read' } },
      {
        key: 'systemReports',
        cells: {
          view: 'platform.reports.read',
          export: 'platform.reports.export',
        },
      },
    ],
  },
  {
    key: 'admin',
    resources: [
      {
        key: 'users',
        cells: {
          view: 'platform.users.read',
          manage: 'platform.users.manage',
          remove: 'platform.users.remove',
        },
      },
      { key: 'invite', cells: { manage: 'platform.users.invite' } },
      { key: 'badge', cells: { manage: 'platform.users.barcode' } },
      {
        key: 'roles',
        cells: { view: 'platform.roles.read', manage: 'platform.roles.manage' },
      },
      { key: 'geo', cells: { manage: 'geo.manage' } },
      { key: 'branches', cells: { manage: 'branches.manage' } },
      {
        key: 'approvalWorkflows',
        cells: { manage: 'approvals.workflow.manage' },
      },
      {
        key: 'organization',
        cells: { manage: 'platform.organizations.manage' },
      },
      { key: 'branding', cells: { manage: 'platform.branding.manage' } },
      {
        key: 'policies',
        cells: {
          view: 'platform.policies.read',
          manage: 'platform.policies.manage',
        },
      },
    ],
  },
  {
    key: 'audit',
    resources: [
      {
        key: 'auditLog',
        cells: {
          view: 'platform.audit.read',
          export: 'platform.audit.export',
        },
      },
      {
        key: 'activity',
        cells: {
          view: 'system.activity.read',
          manage: 'system.activity.restore',
          export: 'system.activity.export',
        },
      },
      { key: 'recordHistory', cells: { view: 'modules.audit' } },
      {
        key: 'trash',
        cells: {
          manage: 'modules.restore',
          remove: 'modules.permanent_delete',
        },
      },
    ],
  },
  {
    key: 'system',
    resources: [
      {
        key: 'notifications',
        cells: {
          view: 'platform.notifications.read',
          manage: 'platform.notifications.preferences',
        },
      },
      { key: 'files', cells: { manage: 'platform.files.upload' } },
      {
        key: 'sessions',
        cells: {
          view: 'platform.sessions.read_all',
          remove: 'platform.sessions.revoke_others',
        },
      },
      { key: 'mfaEnforce', cells: { manage: 'platform.mfa.enforce' } },
      { key: 'mfaReset', cells: { manage: 'platform.mfa.reset' } },
      {
        key: 'apiKeys',
        cells: {
          view: 'platform.api_keys.read',
          manage: 'platform.api_keys.manage',
        },
      },
      {
        key: 'webhooks',
        cells: {
          view: 'platform.webhooks.read',
          manage: 'platform.webhooks.manage',
        },
      },
      { key: 'webhookTest', cells: { manage: 'platform.webhooks.test' } },
      { key: 'webhookReplay', cells: { manage: 'platform.webhooks.replay' } },
    ],
  },
]

/** Areas a "read only" role never sees. */
export const ADMIN_AREAS = ['admin', 'audit', 'system']

/** Giving these out lets someone change who may do what — the design's "sensitive" warning. */
export const SENSITIVE_CODES = [
  'platform.roles.manage',
  'platform.users.invite',
  'platform.users.manage',
  'platform.users.remove',
]

/** Create + approve in one role breaks the maker / checker split (design warning). */
export const MAKER_CHECKER: [string, string] = [
  'obligations.manage',
  'obligations.approve',
]

/** Every member's personal inbox — kept in the "read only" preset. */
export const PERSONAL_CODES = [
  'platform.notifications.read',
  'platform.notifications.preferences',
]
