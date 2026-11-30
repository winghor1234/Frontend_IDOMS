/**
 * How to name a person when all you have is their account row: name, then username, then
 * email — the same order as the backend's `userLabel()` (`common/utils/user-label.ts`), so a
 * person reads the same in the portal as in the audit trail their actions write.
 *
 * Email is no longer guaranteed. Staff added with only a username have none, and every
 * `name ?? email` fallback rendered an empty link for exactly those people — or threw, where it
 * went on to `.slice()` the result for avatar initials.
 */
export interface UserLabelSource {
  name?: string | null
  username?: string | null
  email?: string | null
}

export function userLabel(
  user: UserLabelSource | null | undefined,
  fallback = ''
): string {
  return user?.name?.trim() || user?.username || user?.email || fallback
}

/** The two-letter avatar fallback, from the same label. */
export function userInitials(user: UserLabelSource | null | undefined): string {
  return userLabel(user, '?').slice(0, 2).toUpperCase()
}

/**
 * `@noy.k` — how a username is shown next to a name, so it can't be mistaken for one. Null when
 * there is no username, so callers can `filter(Boolean)` it out of a secondary line.
 */
export function usernameHandle(
  username: string | null | undefined
): string | null {
  return username ? `@${username}` : null
}

/**
 * `userLabel` for a label with no sign-in-ID line under it — a person in a table cell, a stat
 * tile, an export column. A username stands in for a missing name as `@noy.k`, so it can't be
 * read as the person's name.
 *
 * Not for printed output: a printed document tells two people apart by comparing labels, and
 * those labels come from `userLabel`.
 */
export function userLabelOrHandle(
  user: UserLabelSource | null | undefined,
  fallback = ''
): string {
  return (
    user?.name?.trim() ||
    usernameHandle(user?.username) ||
    user?.email ||
    fallback
  )
}

/**
 * The line under a person's label — `@noy.k · noy@shop.la`, either part possibly absent —
 * minus whichever sign-in ID the label already shows: a person with no name is labelled by
 * their first one, and repeating it right underneath reads as a glitch.
 */
export function signInIdsLine(user: UserLabelSource): string {
  const ids = [usernameHandle(user.username), user.email || null].filter(
    (id): id is string => !!id
  )
  return (user.name?.trim() ? ids : ids.slice(1)).join(' · ')
}
