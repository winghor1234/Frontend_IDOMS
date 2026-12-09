import { Link } from '@tanstack/react-router'
import { Ban, Copy, Eye, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { dmy } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { Progress } from '@/shared/components/ui/progress'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table'
import {
  areasReached,
  countIn,
  deleteBlock,
  type MatrixArea,
} from '../model/roles.rules'
import type { Role } from '../model/types'
import { RoleStatusChip, RoleTypeChip } from './role-chips'

interface RowActions {
  onToggle: (r: Role) => void
  onDelete: (r: Role) => void
}

/** The design's role table: name, type, status, permission share, areas, members, created. */
export function RolesTable({
  rows,
  matrix,
  total,
  ...actions
}: { rows: Role[]; matrix: MatrixArea[]; total: number } & RowActions) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.roles.col' })
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-4">{k('role')}</TableHead>
          <TableHead>{k('type')}</TableHead>
          <TableHead>{k('status')}</TableHead>
          <TableHead>{k('perms')}</TableHead>
          <TableHead className="text-right">{k('areas')}</TableHead>
          <TableHead className="text-right">{k('members')}</TableHead>
          <TableHead>{k('created')}</TableHead>
          <TableHead>{k('actions')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <RoleRow
            key={r.id}
            role={r}
            matrix={matrix}
            total={total}
            {...actions}
          />
        ))}
      </TableBody>
    </Table>
  )
}

function RoleRow({
  role: r,
  matrix,
  total,
  onToggle,
  onDelete,
}: { role: Role; matrix: MatrixArea[]; total: number } & RowActions) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.roles' })
  const granted = new Set(r.permission_codes)
  const n = countIn(
    matrix.flatMap((a) => a.codes),
    granted
  )
  const block = deleteBlock(r)
  return (
    <TableRow>
      <TableCell className="max-w-80 pl-4">
        <Link
          to="/platform/roles/$roleId"
          params={{ roleId: r.id }}
          className="font-semibold hover:underline"
        >
          {r.name}
        </Link>
        {r.description && (
          <span className="block truncate text-muted-foreground text-sm">
            {r.description}
          </span>
        )}
      </TableCell>
      <TableCell>
        <RoleTypeChip role={r} />
      </TableCell>
      <TableCell>
        <RoleStatusChip role={r} />
      </TableCell>
      <TableCell>
        <div className="min-w-28 space-y-1">
          <span className="text-sm tabular-nums">
            {k('ofTotal', { n, total })}
          </span>
          <Progress value={total ? (n / total) * 100 : 0} className="h-1.5" />
        </div>
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {areasReached(matrix, granted)}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {r.member_count}
      </TableCell>
      <TableCell className="tabular-nums">{dmy(r.created_at)}</TableCell>
      <TableCell>
        <div className="flex items-center gap-1">
          <Button asChild size="sm" variant="outline">
            <Link to="/platform/roles/create" search={{ from: r.id }}>
              <Copy className="mr-1 size-4" />
              {k('duplicate')}
            </Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="ghost" aria-label={k('more')}>
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="max-w-60">
              <DropdownMenuItem asChild>
                <Link to="/platform/roles/$roleId" params={{ roleId: r.id }}>
                  <Eye className="size-4" />
                  {k('viewPerms')}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem disabled={r.is_system} asChild={!r.is_system}>
                {r.is_system ? (
                  <>
                    <Pencil className="size-4" />
                    {k('edit')}
                  </>
                ) : (
                  <Link
                    to="/platform/roles/$roleId/edit"
                    params={{ roleId: r.id }}
                  >
                    <Pencil className="size-4" />
                    {k('edit')}
                  </Link>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={r.is_system}
                onSelect={() => onToggle(r)}
              >
                <Ban className="size-4" />
                {k(r.is_active ? 'deactivate' : 'activate')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={Boolean(block)}
                onSelect={() => onDelete(r)}
              >
                <Trash2 className="size-4" />
                {k('delete')}
              </DropdownMenuItem>
              {block && (
                <p className="m-0 px-2 pb-1.5 text-muted-foreground text-xs">
                  {k(`why.${block}`, { n: r.member_count })}
                </p>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </TableCell>
    </TableRow>
  )
}
