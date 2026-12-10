import { Link } from '@tanstack/react-router'
import { Ban, Eye, KeyRound, Lock, MoreHorizontal, Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { dmy } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table'
import type { useUserActions } from '../hooks/use-user-actions'
import type { Member } from '../model/types'
import {
  displayName,
  initialOf,
  rowAction,
  statusLock,
} from '../model/users.rules'
import { Avatar, MfaStatus, UserStatusChip } from './user-chips'

type Actions = ReturnType<typeof useUserActions>

interface Props {
  rows: Member[]
  selfId?: string
  selected: ReadonlySet<string>
  onSelect: (ids: string[], on: boolean) => void
  actions: Actions
}

/** The design's user table: who, role, unit, 2FA, status, last used, actions. */
export function UsersTable({
  rows,
  selfId,
  selected,
  onSelect,
  actions,
}: Props) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.users' })
  const all = rows.length > 0 && rows.every((r) => selected.has(r.id))
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10 pl-4">
            <Checkbox
              aria-label={k('selectPage')}
              checked={all}
              onCheckedChange={() =>
                onSelect(
                  rows.map((r) => r.id),
                  !all
                )
              }
            />
          </TableHead>
          <TableHead>{k('col.user')}</TableHead>
          <TableHead>{k('col.role')}</TableHead>
          <TableHead>{k('col.unit')}</TableHead>
          <TableHead>2FA</TableHead>
          <TableHead>{k('col.status')}</TableHead>
          <TableHead>{k('col.lastUsed')}</TableHead>
          <TableHead>{k('col.actions')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((m) => (
          <UserRow
            key={m.id}
            member={m}
            selfId={selfId}
            checked={selected.has(m.id)}
            onCheck={(on) => onSelect([m.id], on)}
            actions={actions}
          />
        ))}
      </TableBody>
    </Table>
  )
}

function UserRow({
  member: m,
  selfId,
  checked,
  onCheck,
  actions,
}: {
  member: Member
  selfId?: string
  checked: boolean
  onCheck: (on: boolean) => void
  actions: Actions
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.users' })
  const lock = statusLock(m, selfId)
  const primary = rowAction(m)
  const last = m.last_active_at ?? m.last_login_at
  return (
    <TableRow data-state={checked ? 'selected' : undefined}>
      <TableCell className="pl-4">
        <Checkbox
          aria-label={k('select', { name: displayName(m) })}
          checked={checked}
          onCheckedChange={(v) => onCheck(v === true)}
        />
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2.5">
          <Avatar initial={initialOf(m)} />
          <span className="min-w-0">
            <Link
              to="/platform/users/$userId"
              params={{ userId: m.id }}
              className="font-semibold hover:underline"
            >
              {displayName(m)}
            </Link>
            <span className="block truncate text-muted-foreground text-xs">
              {[m.username && `@${m.username}`, m.email]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </span>
        </div>
      </TableCell>
      <TableCell>
        {m.role ? (
          <span className="rounded-full border px-2 py-0.5 text-xs">
            {m.role.name}
          </span>
        ) : (
          <span className="text-muted-foreground text-sm">{k('noRole')}</span>
        )}
      </TableCell>
      <TableCell className="text-sm">
        {m.unit ? k(`unit.${m.unit}`) : '—'}
        {m.branch && (
          <span className="block text-muted-foreground text-xs">
            {m.branch.name}
          </span>
        )}
      </TableCell>
      <TableCell>
        <MfaStatus on={m.mfa_enabled} />
      </TableCell>
      <TableCell>
        <UserStatusChip member={m} />
      </TableCell>
      <TableCell className="text-sm tabular-nums">
        {last ? dmy(last) : '—'}
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1">
          {primary === 'open' ? (
            <Button asChild size="sm" variant="outline">
              <Link to="/platform/users/$userId" params={{ userId: m.id }}>
                {k('act.open')}
              </Link>
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              disabled={actions.busy || (primary !== 'resend' && Boolean(lock))}
              onClick={() => actions[primary](m)}
            >
              {k(`act.${primary}`)}
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="ghost" aria-label={k('more')}>
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="max-w-60">
              <DropdownMenuItem asChild>
                <Link to="/platform/users/$userId" params={{ userId: m.id }}>
                  <Eye className="size-4" />
                  {k('openProfile')}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link
                  to="/platform/users/$userId/edit"
                  params={{ userId: m.id }}
                >
                  <Pencil className="size-4" />
                  {k('edit')}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!m.accepted_at}
                onSelect={() => actions.resetLink(m)}
              >
                <KeyRound className="size-4" />
                {k('sendReset')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={Boolean(lock) || m.status === 'PENDING'}
                onSelect={() =>
                  m.status === 'ACTIVE'
                    ? actions.deactivate(m)
                    : actions.activate(m)
                }
              >
                <Ban className="size-4" />
                {k(m.status === 'ACTIVE' ? 'deactivate' : 'activate')}
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                disabled={Boolean(lock) || m.status === 'SUSPENDED'}
                onSelect={() => actions.askSuspend(m)}
              >
                <Lock className="size-4" />
                {k('suspend')}
              </DropdownMenuItem>
              {lock && (
                <p className="m-0 px-2 pb-1.5 text-muted-foreground text-xs">
                  {k(`lock.${lock}`)}
                </p>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </TableCell>
    </TableRow>
  )
}
