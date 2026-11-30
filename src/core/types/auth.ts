export interface User {
  id: string
  /** Null for a username-only account (staff without an email). Display with
   *  `name || username || email` — never assume it is set. */
  email: string | null
  /** Sign-in ID for people without an email. Present on `/me`; null when the account
   *  signs in by email only. */
  username?: string | null
  /** An admin set this password: `PasswordChangeGate` holds the app until the person
   *  picks their own. Present on `/me`. */
  must_change_password?: boolean
  name: string | null
  /** Free-text "about me". Added with the "My account" feature; `/me` supplies it. */
  bio?: string | null
  /** Contact phone. Present on `/me` at runtime; typed here so callers drop `as any`. */
  phone?: string | null
  avatar_url: string | null
  status: string
  /** Timestamp the email was verified, or null. Present on `/me`; drives the
   *  "verified" badge and the account security checklist. */
  email_verified_at?: string | null
  /** Last successful sign-in. Present on `/me`; shown in the account header. */
  last_login_at?: string | null
  /** Whether two-factor auth is active. Present on `/me`; the authoritative live
   *  value comes from GET /me/security/mfa/status. */
  mfa_enabled?: boolean
  /** True for platform operators (not org-scoped). Gates the platform-staff
   *  console. Defaults to false for tenant users. */
  is_platform_staff?: boolean
  platform_staff_role?: string | null
}

export interface Organization {
  id: string
  name: string
  slug: string
  logo_url: string | null
  currency?: string | null
  /** Display default, loose BCP-47 (`en-US`). */
  locale?: string | null
  /**
   * The language this tenant AUTHORS its content in — the base a translation falls back to.
   * A bare `SupportedLang` tag. Optional so a cached pre-upgrade `/me` snapshot still parses;
   * readers fall back to `'lo'`, the product default.
   */
  content_base_locale?: string | null
  /**
   * The CONTENT languages this org publishes in — enabled only, in display order, base
   * included. THE single source for every language list in this app: the translation editor's
   * tabs, the import template's per-locale columns, and the language picker all read it, and
   * none of them keeps a hardcoded copy any more.
   *
   * Distinct from `SUPPORTED_LANGS`, which is the set of languages the APP ships an interface
   * for — compile-time, identical for every tenant, and unaffected by anything here. An entry
   * whose `has_ui_bundle` is false is a language we have no chrome for; `ui_fallback_code`
   * names the locale that renders instead.
   *
   * Optional so a cached pre-upgrade `/me` snapshot still parses; readers fall back to the
   * five this product shipped with.
   */
  languages?: OrgLanguage[]
  /**
   * The INTERFACE languages — what a UI language switcher renders. A different question from
   * `languages` above and a different answer: that is which languages the content TEXT exists
   * in, this is which languages the chrome may be run in. Neither is a subset of the other.
   *
   * Optional for the same reason as `languages`: a cached pre-upgrade `/me` snapshot omits it.
   */
  ui_languages?: OrgLanguage[]
}

/** One content language, as `/me` describes it. Mirrors the backend's `LanguageInfo`. */
export interface OrgLanguage {
  /** Catalog code — `lo`, `en`, `ja`, `zh-Hant`. Stored in `entity_translation.locale`. */
  code: string
  /** Endonym, e.g. `ລາວ` / `日本語`. What every picker and tab shows. */
  native_name: string
  english_name: string
  /** BCP-47 tag for `Intl` — `ja-JP`. Not the same as `code`. */
  intl_tag: string
  direction: 'ltr' | 'rtl'
  /** Whether this app ships interface strings for it. False => chrome uses `ui_fallback_code`. */
  has_ui_bundle: boolean
  /** CONTENT — may content be authored in this language. */
  enabled: boolean
  /**
   * INTERFACE — is this language offered in the app's language picker.
   *
   * A DIFFERENT SWITCH FROM `enabled`, and independent of it: English chrome over Lao-only
   * content sets this and not that. Already masked with `has_ui_bundle` by the server, so a
   * `true` here always means the app really does ship strings for it.
   */
  ui_enabled: boolean
  /** Always populated by the server, so a client never has to decide a fallback. */
  ui_fallback_code: string
  sort_order: number
  /**
   * ISO 3166-1 alpha-2 of the flag that stands for this language in a picker. A UI affordance,
   * not a claim that a language belongs to a country — the server decides it, so five apps
   * cannot each pick a different flag for English.
   */
  flag_code: string
  /** Root-relative backend path. Resolve with `buildStaticUrl` — the API origin varies. */
  flag_url: string
}

/** A branch the signed-in member may operate. Owners get every active org
 *  branch; other members only their assigned ones. Sourced from `/me`. */
export interface MeBranch {
  id: string
  name: string
  is_default: boolean
}

/**
 * The role the member holds in this org. A property of the MEMBERSHIP, not the user, so it
 * is null whenever no org is selected. `name` is rendered RAW everywhere — seeded system
 * role names are English proper nouns by decision, and a custom role's name is whatever the
 * org typed. Do not derive an i18n key from it.
 */
export interface MeRole {
  id: string
  name: string
}

export interface MeResponse {
  user: User
  organization: Organization
  role: MeRole | null
  permissions: string[]
  /** Branches the member may operate; drives branch pickers/filters. */
  branches: MeBranch[]
  /** The member's preferred branch among `branches`, if any. */
  default_branch_id: string | null
  entitlements: {
    modules: string[]
    limits: Record<string, number>
    usage: Record<string, number>
  }
}
