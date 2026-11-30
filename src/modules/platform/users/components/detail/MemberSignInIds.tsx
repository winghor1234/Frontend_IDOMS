import { AtSign, Mail } from 'lucide-react'

import { CopyValue } from '@/shared/components/ui/copy-value'

/**
 * The profile hero's sign-in IDs, each copyable. Either may be missing — a username-only member
 * has no email line, an email-only member no username line — and with neither there is no row.
 */
export function MemberSignInIds({
  username,
  email,
}: {
  username: string | null
  email: string | null
}) {
  if (!username && !email) return null
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground text-sm">
      {username ? (
        <span className="flex min-w-0 items-center gap-1.5">
          <AtSign className="size-3.5 shrink-0" />
          <CopyValue value={username} />
        </span>
      ) : null}
      {email ? (
        <span className="flex min-w-0 items-center gap-1.5">
          <Mail className="size-3.5 shrink-0" />
          <CopyValue value={email} />
        </span>
      ) : null}
    </div>
  )
}
