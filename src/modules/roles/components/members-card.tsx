import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/button'
import { useRoleMembers } from '../api/queries'

const FIRST = 6

/** Aside of the role detail: who holds the role (first six, then "show all"). */
export function MembersCard({
  roleId,
  count,
}: {
  roleId: string
  count: number
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.roles.members',
  })
  const members = useRoleMembers(roleId).data ?? []
  const [all, setAll] = useState(false)
  const shown = all ? members : members.slice(0, FIRST)
  return (
    <section className="h-fit overflow-hidden rounded-lg border bg-card">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h3 className="m-0 font-bold text-sm">{k('title')}</h3>
        <span className="text-muted-foreground text-xs">
          {k('count', { n: count })}
        </span>
      </div>
      {shown.map((m) => {
        const name = m.name || m.email || '—'
        return (
          <div
            key={m.user_id}
            className="flex items-center gap-2.5 border-b px-4 py-2.5"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted font-semibold text-sm">
              {name.slice(0, 1)}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium text-sm">{name}</span>
              {m.name && m.email && (
                <span className="block truncate text-muted-foreground text-xs">
                  {m.email}
                </span>
              )}
            </span>
          </div>
        )
      })}
      {members.length === 0 && (
        <p className="m-0 px-4 py-3 text-muted-foreground text-sm">
          {k('none')}
        </p>
      )}
      <div className="flex flex-wrap gap-2 px-4 py-3">
        {members.length > FIRST && (
          <Button size="sm" variant="ghost" onClick={() => setAll(!all)}>
            {all ? k('less') : k('all', { n: members.length })}
          </Button>
        )}
        <Button asChild size="sm" variant="outline">
          <Link to="/platform/users">{k('assign')}</Link>
        </Button>
      </div>
    </section>
  )
}
