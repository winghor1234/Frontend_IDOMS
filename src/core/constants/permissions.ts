/**
 * Every code below is a real entry in the backend catalog
 * (`nafri-backend/src/config/permissions.ts`). An unknown code is granted to NOBODY, not even
 * Owner — whose `grants: 'ALL'` means every code IN THE CATALOG, and a custom role rejects
 * unknown codes outright (`role.service.ts` `validateCodes`) — so anything gated on one is
 * invisible to every user forever. Add a code here only after it exists there.
 */
export const PERMISSIONS = {
  // Platform
  USERS_READ: 'platform.users.read',
  USERS_INVITE: 'platform.users.invite',
  USERS_MANAGE: 'platform.users.manage',
  ORGS_MANAGE: 'platform.organizations.manage',
  ROLES_READ: 'platform.roles.read',
  /** ບົດບາດ ແລະສິດ pages — administrators only (the role pickers only need ROLES_READ). */
  ROLES_MANAGE: 'platform.roles.manage',
  AUDIT_READ: 'platform.audit.read',
  // Org-wide tools that sit outside the `platform.*` family
  ACTIVITY_READ: 'system.activity.read',
  /** The Trash Center. Checked in addition to the code that owns the trashed resource. */
  RESTORE: 'modules.restore',
  // Obligation tracking
  PROJECTS_READ: 'projects.read',
  PROJECTS_MANAGE: 'projects.manage',
  OBLIGATIONS_READ: 'obligations.read',
  OBLIGATIONS_MANAGE: 'obligations.manage',
  PAYMENTS_READ: 'payments.read',
  PAYMENTS_RECORD: 'payments.record',
  PAYMENTS_VERIFY: 'payments.verify',
  CERTIFICATES_READ: 'certificates.read',
  CERTIFICATES_ISSUE: 'certificates.issue',
  REPORTS_READ: 'reports.read',
  APPROVALS_READ: 'approvals.read',
  APPROVAL_WORKFLOWS_MANAGE: 'approvals.workflow.manage',
  /** ພູມສາດ admin pages; the pickers are open to every member. */
  GEO_MANAGE: 'geo.manage',
  PERIODS_MANAGE: 'periods.manage',
  /** ສາຂາ admin pages; the branch picker is open to every member. */
  BRANCHES_MANAGE: 'branches.manage',
  /** ການແຈ້ງເຕືອນ: read (every role), send (tracking), manage templates / rules / channels (admin). */
  MESSAGING_READ: 'messaging.read',
  MESSAGING_SEND: 'messaging.send',
  MESSAGING_MANAGE: 'messaging.manage',
  IMPORTS_RUN: 'imports.run',
  /** ກວດສອບ: read (every role), manage audits (inspection, head), criteria library (admin). */
  AUDITS_READ: 'audits.read',
  AUDITS_MANAGE: 'audits.manage',
  AUDITS_CRITERIA: 'audits.criteria',
  COMPLAINTS_READ: 'complaints.read',
  COMPLAINTS_MANAGE: 'complaints.manage',
  COMPLAINTS_ASSIGN: 'complaints.assign',
  COMPLAINTS_WORK: 'complaints.work',
} as const
