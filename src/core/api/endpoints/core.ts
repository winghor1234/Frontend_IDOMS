export const coreEndpoints = {
  auth: {
    login: '/auth/login',
    loginMfa: '/auth/login/mfa',
    refresh: '/auth/refresh',
    logout: '/auth/logout',
    forgotPassword: '/auth/forgot-password',
    resetPassword: '/auth/reset-password',
    sessions: '/auth/sessions',
    session: (id: string) => `/auth/sessions/${id}`,
    webauthn: {
      registerOptions: '/auth/webauthn/register/options',
      registerVerify: '/auth/webauthn/register/verify',
      loginOptions: '/auth/webauthn/login/options',
      loginVerify: '/auth/webauthn/login/verify',
      credentials: '/auth/webauthn/credentials',
      credential: (id: string) => `/auth/webauthn/credentials/${id}`,
    },
  },

  me: {
    get: '/me',
    organizations: '/me/organizations',
    profile: '/me/profile',
    avatar: '/me/avatar',
    changePassword: '/me/change-password',
    preferences: '/me/preferences',
    emailChange: '/me/email-change',
    /** PUBLIC — the opaque token in the body is the credential. */
    emailChangeVerify: '/me/email-change/verify',
    username: '/me/username',
    emailRemove: '/me/email/remove',
    security: {
      sessions: '/me/security/sessions',
      session: (id: string) => `/me/security/sessions/${id}`,
      revokeOtherSessions: '/me/security/sessions/revoke-others',
      apiKeys: '/me/security/api-keys',
      apiKey: (id: string) => `/me/security/api-keys/${id}`,
      mfaStatus: '/me/security/mfa/status',
      mfaEnroll: '/me/security/mfa/enroll',
      mfaVerify: '/me/security/mfa/verify',
      mfaDisable: '/me/security/mfa/disable',
      mfaRecoveryCodesRegenerate: '/me/security/mfa/recovery-codes/regenerate',
    },
  },

  users: {
    list: '/users',
    stats: '/users/stats',
    detail: (id: string) => `/users/${id}`,
    profile: (id: string) => `/users/${id}/profile`,
    invite: '/users/invite',
    /** Commits ONE CHUNK of an Excel import; the client slices the file and shows progress. */
    import: '/users/import',
    /** Read-only dry run over the whole file — resolves role/branch NAMES and counts user seats. */
    importPreview: '/users/import/preview',
    resendInvite: '/users/resend-invite',
    acceptInvite: '/users/accept-invite',
    usernameAvailable: '/users/username-available',
    activate: (id: string) => `/users/${id}/activate`,
    deactivate: (id: string) => `/users/${id}/deactivate`,
    setStatus: (id: string) => `/users/${id}/status`,
    assignRole: (id: string) => `/users/${id}/role`,
    resetMfa: (id: string) => `/users/${id}/reset-mfa`,
    sendPasswordReset: (id: string) => `/users/${id}/send-password-reset`,
    /** An admin sets a managed member's password; the server signs them out everywhere. */
    setPassword: (id: string) => `/users/${id}/set-password`,
    /** The staff badge (barcode + QR scan credential). */
    badge: (id: string) => `/users/${id}/badge`,
    badgeRegenerate: (id: string) => `/users/${id}/badge/regenerate`,
    /** Devices a member is signed in on (security tab), and signing one out. */
    sessions: (id: string) => `/users/${id}/sessions`,
    session: (id: string, sessionId: string) =>
      `/users/${id}/sessions/${sessionId}`,
  },

  roles: {
    list: '/roles',
    detail: (id: string) => `/roles/${id}`,
    create: '/roles',
    permissions: '/roles/permissions',
    members: (id: string) => `/roles/${id}/members`,
  },

  organizations: {
    current: '/organizations/me',
    /** Same path as `current`; named separately so a PATCH call site reads as an update. */
    update: '/organizations/me',
    /** POST multipart (field "file") to replace, DELETE to clear. */
    logo: '/organizations/me/logo',
  },

  countries: {
    /** `?shape=grouped|flat` and `?search=` — compose with `toQuery`, never inline. */
    list: '/countries',
  },

  // ── Obligation tracking (ລະບົບຕິດຕາມພັນທະ) ──────────────────────────────
  geo: {
    options: '/geo/options',
    areas: '/geo/areas',
    summary: '/geo/areas/summary',
    check: '/geo/areas/check',
    nextCode: '/geo/areas/next-code',
    area: (id: string) => `/geo/areas/${id}`,
  },
  branches: {
    list: '/branches',
    options: '/branches/options',
    check: '/branches/check',
    one: (id: string) => `/branches/${id}`,
    managers: (id: string) => `/branches/${id}/managers`,
    manager: (id: string, userId: string) =>
      `/branches/${id}/managers/${userId}`,
  },

  companies: {
    list: '/companies',
    duplicates: '/companies/duplicates',
    detail: (id: string) => `/companies/${id}`,
    primaryContact: (id: string) => `/companies/${id}/primary-contact`,
  },

  projects: {
    list: '/projects',
    create: '/projects',
    detail: (id: string) => `/projects/${id}`,
    licenses: (id: string) => `/projects/${id}/licenses`,
    schedule: (id: string) => `/projects/${id}/schedule`,
    documents: (id: string) => `/projects/${id}/documents`,
    document: (id: string, docId: string) =>
      `/projects/${id}/documents/${docId}`,
    submit: (id: string) => `/projects/${id}/submit`,
    summary: '/projects/summary',
    exportXlsx: '/projects/export.xlsx',
    history: (id: string) => `/projects/${id}/history`,
    suspend: (id: string) => `/projects/${id}/suspend`,
    reactivate: (id: string) => `/projects/${id}/reactivate`,
    approve: (id: string) => `/projects/${id}/approve`,
    return: (id: string) => `/projects/${id}/return`,
    reject: (id: string) => `/projects/${id}/reject`,
  },

  obligations: {
    list: '/obligations',
    create: '/obligations',
    types: '/obligations/types',
    defaultTerms: '/obligations/default-terms',
    stats: '/obligations/stats',
    summary: '/obligations/summary',
    exportXlsx: '/obligations/export.xlsx',
    detail: (id: string) => `/obligations/${id}`,
    submit: (id: string) => `/obligations/${id}/submit`,
    approve: (id: string) => `/obligations/${id}/approve`,
    return: (id: string) => `/obligations/${id}/return`,
    reject: (id: string) => `/obligations/${id}/reject`,
    collect: (id: string) => `/obligations/${id}/collect`,
    escalate: (id: string) => `/obligations/${id}/escalate`,
    payment: (id: string) => `/obligations/${id}/payment`,
    objections: (id: string) => `/obligations/${id}/objections`,
    cancel: (id: string) => `/obligations/${id}/cancel`,
    withdraw: (id: string) => `/obligations/${id}/withdraw`,
    followUps: (id: string) => `/obligations/${id}/follow-ups`,
    documents: (id: string) => `/obligations/${id}/documents`,
    document: (id: string, docId: string) =>
      `/obligations/${id}/documents/${docId}`,
  },
  periods: {
    list: '/periods',
    calendar: '/periods/calendar',
    detail: (id: string) => `/periods/${id}`,
    close: (id: string) => `/periods/${id}/close`,
    plans: '/periods/plans',
    plan: (id: string) => `/periods/plans/${id}`,
  },
  extensions: {
    list: '/extensions',
    options: '/extensions/options',
    export: '/extensions/export.xlsx',
    detail: (id: string) => `/extensions/${id}`,
    submit: (id: string) => `/extensions/${id}/submit`,
  },
  payments: {
    list: '/payments',
    summary: '/payments/summary',
    detail: (id: string) => `/payments/${id}`,
    verify: (id: string) => `/payments/${id}/verify`,
    needEvidence: (id: string) => `/payments/${id}/need-evidence`,
    reject: (id: string) => `/payments/${id}/reject`,
    resubmit: (id: string) => `/payments/${id}/resubmit`,
    export: '/payments/export.xlsx',
    checkReference: '/payments/check-reference',
    payable: '/payments/payable',
  },
  messaging: {
    summary: '/messaging/summary',
    messages: '/messaging/messages',
    export: '/messaging/messages/export.xlsx',
    retry: '/messaging/messages/retry',
    message: (id: string) => `/messaging/messages/${id}`,
    cancel: (id: string) => `/messaging/messages/${id}/cancel`,
    recipient: (id: string) => `/messaging/messages/${id}/recipient`,
    recipients: '/messaging/recipients',
    templates: '/messaging/templates',
    templateTest: '/messaging/templates/test',
    template: (id: string) => `/messaging/templates/${id}`,
    templateCopy: (id: string) => `/messaging/templates/${id}/copy`,
    rules: '/messaging/rules',
    rulesRun: '/messaging/rules/run',
    rule: (id: string) => `/messaging/rules/${id}`,
    settings: '/messaging/settings',
    settingsTest: '/messaging/settings/test',
  },
  imports: {
    summary: '/imports/summary',
    list: '/imports',
    template: (type: string) => `/imports/templates/${type}`,
    job: (id: string) => `/imports/${id}`,
    mapping: (id: string) => `/imports/${id}/mapping`,
    validate: (id: string) => `/imports/${id}/validate`,
    rows: (id: string) => `/imports/${id}/rows`,
    row: (id: string, rowNo: number) => `/imports/${id}/rows/${rowNo}`,
    duplicates: (id: string) => `/imports/${id}/duplicates`,
    commit: (id: string) => `/imports/${id}/commit`,
    cancel: (id: string) => `/imports/${id}/cancel`,
    errors: (id: string) => `/imports/${id}/errors.xlsx`,
  },
  audits: {
    list: '/audits',
    summary: '/audits/summary',
    export: '/audits/export.xlsx',
    history: '/audits/history',
    historyExport: '/audits/history.xlsx',
    options: '/audits/options',
    criteria: '/audits/criteria',
    criterion: (id: string) => `/audits/criteria/${id}`,
    criterionActive: (id: string) => `/audits/criteria/${id}/active`,
    settings: '/audits/settings',
    detail: (id: string) => `/audits/${id}`,
    marks: (id: string) => `/audits/${id}/marks`,
    submit: (id: string) => `/audits/${id}/submit`,
    reopen: (id: string) => `/audits/${id}/reopen`,
    evidence: (id: string) => `/audits/${id}/evidence`,
    resolveFinding: (id: string, findingId: string) =>
      `/audits/${id}/findings/${findingId}/resolve`,
  },
  dashboard: {
    summary: '/dashboard',
    tasks: '/dashboard/tasks',
  },
  complaints: {
    list: '/complaints',
    summary: '/complaints/summary',
    export: '/complaints/export.xlsx',
    report: '/complaints/report',
    reportExport: '/complaints/report.xlsx',
    options: '/complaints/options',
    assign: '/complaints/assign',
    detail: (id: string) => `/complaints/${id}`,
    step: (id: string, step: 'receive' | 'review' | 'start') =>
      `/complaints/${id}/${step}`,
    entries: (id: string) => `/complaints/${id}/entries`,
    resolve: (id: string) => `/complaints/${id}/resolve`,
    reject: (id: string) => `/complaints/${id}/reject`,
    close: (id: string) => `/complaints/${id}/close`,
    business: (id: string) => `/complaints/${id}/business`,
    files: (id: string) => `/complaints/${id}/files`,
  },
  reports: {
    data: '/reports/data',
    exports: '/reports/exports',
    exportFile: (id: string) => `/reports/exports/${id}/file`,
  },
  certificates: {
    list: '/certificates',
    ready: '/certificates/ready',
    summary: '/certificates/summary',
    export: '/certificates/export.xlsx',
    detail: (id: string) => `/certificates/${id}`,
    revoke: (id: string) => `/certificates/${id}/revoke`,
    /** Public: the QR token or the printed OTS code. */
    verify: (key: string) => `/public/certificates/${encodeURIComponent(key)}`,
  },

  approvals: {
    list: '/approvals',
    queue: '/approvals/queue',
    history: '/approvals/history',
    historyXlsx: '/approvals/history.xlsx',
    detail: (id: string) => `/approvals/${id}`,
    comments: (id: string) => `/approvals/${id}/comments`,
    remind: (id: string) => `/approvals/${id}/remind`,
    preview: '/approvals/preview',
  },

  approvalWorkflows: {
    options: '/approval-workflows/options',
    one: (type: string) => `/approval-workflows/${type}`,
    draft: (type: string) => `/approval-workflows/${type}/draft`,
    publish: (type: string) => `/approval-workflows/${type}/publish`,
  },

  files: {
    /** `POST /files` with multipart `file`. (It was `/files/upload`, which has never existed.) */
    upload: '/files',
    detail: (id: string) => `/files/${id}`,
  },

  notifications: {
    list: '/notifications',
    markRead: (id: string) => `/notifications/${id}/read`,
    markAllRead: '/notifications/read-all',
  },

  auditLogs: {
    list: '/audit-logs',
  },

  /** Cross-module activity feed and per-record change history. */
  system: {
    activity: '/system/activity',
    activityDetail: (id: string) => `/system/activity/${id}`,
    activityFacets: '/system/activity/facets',
    activityStats: '/system/activity/stats',
    history: (entity: string, id: string) => `/system/history/${entity}/${id}`,
  },

  trash: {
    root: '/trash',
    summary: '/trash/summary',
    restore: '/trash/restore',
    purge: '/trash/purge',
  },
} as const
