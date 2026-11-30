/**
 * The `meta` object our backend attaches to a narrow allowlist of error codes
 * (see `errorHandler.ts`'s `DETAIL_BEARING`) — e.g. `limit_exceeded`, `language_in_use`,
 * `identity_conflict`.
 * Optional because most errors carry no `meta` at all.
 */
export interface ApiErrorMeta {
  limit_key?: string
  limit?: number
  current?: number
  plan_name?: string | null
  /**
   * `language_in_use` (409): how many translated values a language delete would destroy, so
   * Settings ▸ Language can put the number in front of the owner and offer "disable" instead.
   * The backend drops `details` for every code outside its `DETAIL_BEARING` allowlist, so a
   * field only appears here once it has earned a place there.
   */
  translation_count?: number
  /**
   * `identity_conflict` (409): WHICH sign-in field clashed and why, so a form can mark the
   * right box and say it in the viewer's language. `suggestion` is a free username to offer
   * — only some routes send one (not `PUT /me/username`). `reason` is also all that
   * `credentials_not_managed` (403) carries, hence the open string.
   */
  field?: 'email' | 'username'
  reason?: 'taken' | 'account_exists' | 'username_mismatch' | (string & {})
  suggestion?: string | null
  /** `duplicate_tin` (409): the company that already owns the TIN — offer "link" to it. */
  company_id?: string
  deleted?: boolean
  /** `incomplete_sections` (400): registration sections that block a submit. */
  missing_sections?: string[]
}

/**
 * One 422 validation issue, mirroring the backend's per-field shape (`loc` is the
 * field path as an array, e.g. `['items', 0, 'name']`, so nested/array fields are
 * still addressable). `type` is on the shape because most issues carry it, but the
 * fetcher tolerates a raw issue missing it (defaults to `''`) rather than dropping
 * the whole issue.
 */
export interface ApiErrorIssue {
  loc: string[]
  msg: string
  type: string
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly detail?: string,
    public readonly code?: string,
    public readonly cause?: unknown,
    public readonly meta?: ApiErrorMeta,
    public readonly issues?: ApiErrorIssue[]
  ) {
    super(message)
    this.name = 'ApiError'
  }

  static isApiError(value: unknown): value is ApiError {
    return value instanceof ApiError
  }

  get isUnauthorized(): boolean {
    return this.status === 401
  }

  get isForbidden(): boolean {
    return this.status === 403
  }

  get isNotFound(): boolean {
    return this.status === 404
  }

  get isValidationError(): boolean {
    return this.status === 422
  }

  get isConflict(): boolean {
    return this.status === 409
  }

  get errorDetail(): string {
    return this.detail?.trim() ? this.detail : this.message
  }
}

/**
 * `detail` here can be a plain string OR a FastAPI/ValidationError-style array of
 * `{ loc, msg, type }` issues — `String(anArray[0])` on the latter used to print the
 * literal text `"[object Object]"`. Mirrors `getErrorMessageAndCode` in
 * `core/utils/fetcher.ts`: first issue's `msg` (or every `msg` joined, when there's
 * more than one) becomes the message, and the raw issues survive as `ApiErrorIssue[]`
 * so callers like `applyServerFieldErrors` can still map them to form fields.
 */
function extractDetail(detail: unknown): {
  message: string | undefined
  issues: ApiErrorIssue[] | undefined
} {
  if (typeof detail === 'string') {
    return { message: detail.trim() ? detail : undefined, issues: undefined }
  }
  if (Array.isArray(detail) && detail.length > 0) {
    const issues: ApiErrorIssue[] = []
    for (const d of detail) {
      if (!d || typeof d !== 'object' || !('msg' in d) || !d.msg) continue
      const loc = Array.isArray((d as { loc?: unknown }).loc)
        ? (d as { loc: unknown[] }).loc.map(String)
        : []
      const type = (d as { type?: unknown }).type
      issues.push({
        loc,
        msg: String((d as { msg: unknown }).msg),
        type: typeof type === 'string' ? type : '',
      })
    }
    if (issues.length > 0) {
      const message =
        issues.length > 1 ? issues.map((i) => i.msg).join('; ') : issues[0].msg
      return { message, issues }
    }
  }
  return { message: undefined, issues: undefined }
}

export function parseApiError(error: unknown): ApiError {
  if (ApiError.isApiError(error)) return error

  if (error && typeof error === 'object') {
    const maybe = error as { response?: { status?: unknown; data?: unknown } }
    const status =
      typeof maybe.response?.status === 'number' ? maybe.response.status : 0

    const data = maybe.response?.data
    const rawDetail =
      data && typeof data === 'object' && 'detail' in data
        ? (data as { detail?: unknown }).detail
        : undefined
    const { message: detail, issues } = extractDetail(rawDetail)

    if (status)
      return new ApiError(
        detail || 'Request failed',
        status,
        detail,
        undefined,
        error,
        undefined,
        issues
      )
  }

  if (error instanceof Error)
    return new ApiError(error.message, 0, undefined, undefined, error)
  return new ApiError('Unknown error', 0, undefined, undefined, error)
}
