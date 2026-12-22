
export interface ApiErrorMeta {
  limit_key?: string
  limit?: number
  current?: number
  plan_name?: string | null
  translation_count?: number
  field?: 'email' | 'username' | 'code' | 'name_lo' | 'parent_id'
  /** Also `import_file` (400): EMPTY / UNREADABLE / NO_SHEET / TOO_MANY_ROWS. */
  reason?: 'taken' | 'account_exists' | 'username_mismatch' | (string & {})
  suggestion?: string | null
  /** `duplicate_tin` (409): the company that already owns the TIN — offer "link" to it. */
  company_id?: string
  deleted?: boolean
  /** `duplicate_tin` on a business of another branch: that branch's name (no id — data scope). */
  other_branch?: string | null
  /** `incomplete_sections` (400): registration sections that block a submit. */
  missing_sections?: string[]
  /** `geo_conflict` (409): the area that already has this code / name. */
  existing_id?: string
  /** `geo_in_use` (409): what still refers to the area. */
  projects?: number
  companies?: number
  children?: number
}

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
