/**
 * The org-scoped surface: identity, tenancy, and the shared resources (currencies, trash, usage,
 * departments, translations, the activity feed).
 *
 * Paths are relative to `/api/v1` — `apiClient` prepends it. They are BARE: no query
 * string, no trailing slash. Filters are composed at the call site with `toQuery`.
 */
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
    /**
     * Biometric sign-in. `login/*` is public and mirrors `/auth/login`; `register/*` and
     * the credential list are authenticated — a passkey is added to an account that
     * already exists, never used to create one.
     */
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
    /**
     * Sign-in details. Both re-verify the current password and answer 401 for a wrong one
     * — a DOMAIN signal — so, like `changePassword`, their callers use `me-request.ts`.
     * `emailRemove` is a POST because it carries that password in a body.
     */
    username: '/me/username',
    emailRemove: '/me/email/remove',
    security: {
      sessions: '/me/security/sessions',
      session: (id: string) => `/me/security/sessions/${id}`,
      revokeOtherSessions: '/me/security/sessions/revoke-others',
      apiKeys: '/me/security/api-keys',
      apiKey: (id: string) => `/me/security/api-keys/${id}`,
      /**
       * MFA. `verify`/`disable`/`regenerate` answer 400/401 as a DOMAIN signal (wrong code
       * or password), so their callers go through `postSensitive` to bypass the shared
       * fetcher's 401 → redirect-to-login path.
       */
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
    /**
     * The Add member form's live "is this username free?" — `?username=` composed with
     * `toQuery`. Invite-gated like the form: a bad or reserved name is an ANSWER, not a 422.
     */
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
  },

  roles: {
    list: '/roles',
    detail: (id: string) => `/roles/${id}`,
    create: '/roles',
    permissions: '/roles/permissions',
  },

  organizations: {
    /**
     * The caller's own org. PATCH uses the same path: the org comes from the token, never
     * the URL — there is no `/organizations/:id` for tenants.
     */
    current: '/organizations/me',
    /** Same path as `current`; named separately so a PATCH call site reads as an update. */
    update: '/organizations/me',
    /** POST multipart (field "file") to replace, DELETE to clear. */
    logo: '/organizations/me/logo',
  },

  /**
   * Which CONTENT languages this organization publishes its content in.
   *
   * Tenant-scoped, so it lives here and not in `platformEndpoints` — that barrel is the
   * platform-staff console under `/api/v1/platform`, gated on staff, and nothing a vendor
   * touches belongs in it.
   *
   * The RENDER list is not fetched from here. Every app already receives its org's enabled
   * languages on `/me`, so a translation form needs no call at all; these routes are the
   * management surface, and the only place a DISABLED language is visible.
   */
  languages: {
    /** Every language the platform knows, flagged with whether this org already has it. */
    catalog: '/languages/catalog',
    /** This org's languages, including disabled ones. */
    list: '/languages',
    create: '/languages',
    detail: (code: string) => `/languages/${code}`,
  },

  /**
   * Platform reference data: every country, grouped by continent and UN subregion, each with a
   * flag asset. Not tenant data — the response is identical for every org, so it is cached hard
   * and gated on nothing but `authGuard`.
   *
   * The flag paths it returns are `/static/...`, OUTSIDE `/api/v1`. Resolve them with
   * `buildStaticUrl`, never `buildApiUrl`.
   */
  countries: {
    /** `?shape=grouped|flat` and `?search=` — compose with `toQuery`, never inline. */
    list: '/countries',
  },

  // ── Obligation tracking (ລະບົບຕິດຕາມພັນທະ) ──────────────────────────────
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
    approve: (id: string) => `/projects/${id}/approve`,
    return: (id: string) => `/projects/${id}/return`,
  },

  obligations: {
    list: '/obligations',
    create: '/obligations',
    types: '/obligations/types',
    stats: '/obligations/stats',
    detail: (id: string) => `/obligations/${id}`,
    submit: (id: string) => `/obligations/${id}/submit`,
    approve: (id: string) => `/obligations/${id}/approve`,
    return: (id: string) => `/obligations/${id}/return`,
    collect: (id: string) => `/obligations/${id}/collect`,
    escalate: (id: string) => `/obligations/${id}/escalate`,
    payment: (id: string) => `/obligations/${id}/payment`,
    objections: (id: string) => `/obligations/${id}/objections`,
    cancel: (id: string) => `/obligations/${id}/cancel`,
  },
  payments: {
    list: '/payments',
    summary: '/payments/summary',
    detail: (id: string) => `/payments/${id}`,
    verify: (id: string) => `/payments/${id}/verify`,
    needEvidence: (id: string) => `/payments/${id}/need-evidence`,
  },
  reminders: {
    list: '/reminders',
    run: '/reminders/run',
  },
  reports: {
    collection: '/reports/collection',
    collectionDetail: '/reports/collection/detail',
    collectionXlsx: '/reports/collection.xlsx',
  },
  certificates: {
    list: '/certificates',
    ready: '/certificates/ready',
    summary: '/certificates/summary',
    detail: (id: string) => `/certificates/${id}`,
    sign: (id: string) => `/certificates/${id}/sign`,
    revoke: (id: string) => `/certificates/${id}/revoke`,
    verify: (token: string) =>
      `/public/certificates/${encodeURIComponent(token)}`,
  },

  approvals: {
    list: '/approvals',
    detail: (id: string) => `/approvals/${id}`,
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

  /**
   * Per-locale values for vendor-authored entity text. ONE pair of routes for every
   * translatable entity — `entity_type` is the backend's `TRANSLATABLE` registry key, which is
   * also the model's table name.
   */
  translations: {
    detail: (entityType: string, id: string) =>
      `/translations/${entityType}/${id}`,
  },

  /**
   * One kernel for every soft-deletable resource. The resource is a QUERY PARAM, not a path
   * segment, so these four paths cover every resource the backend registers (currencies,
   * branches and roles today) and adding one needs no change here at all.
   *
   * `purge` is a POST rather than a DELETE because it carries a body (`{ resource, ids }`), and
   * DELETE-with-body is unreliable across proxies.
   */
  trash: {
    root: '/trash',
    summary: '/trash/summary',
    restore: '/trash/restore',
    purge: '/trash/purge',
  },
} as const
