import { Link } from '@tanstack/react-router'
import { Award, Ban, Eye, MoreHorizontal, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/button'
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
import type { Branch } from '../model/types'
import { BranchStatusChip, MainChip } from './branch-chips'

export interface BranchRowActions {
  onMain: (b: Branch) => void
  onToggle: (b: Branch) => void
  onDelete: (b: Branch) => void
}

const Sub = ({ children }: { children: React.ReactNode }) => (
  <span className="block text-muted-foreground text-xs">{children}</span>
)

/** The design's branch table: branch, place, contact, responsibility, status, actions. */
export function BranchesTable({
  rows,
  desc,
  onSort,
  ...actions
}: {
  rows: Branch[]
  desc: boolean
  onSort: () => void
} & BranchRowActions) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.branches' })
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead
            className="pl-4"
            aria-sort={desc ? 'descending' : 'ascending'}
          >
            <button type="button" className="font-semibold" onClick={onSort}>
              {k('col.branch')} {desc ? '▼' : '▲'}
            </button>
          </TableHead>
          <TableHead>{k('col.place')}</TableHead>
          <TableHead>{k('col.contact')}</TableHead>
          <TableHead>{k('col.duty')}</TableHead>
          <TableHead>{k('col.status')}</TableHead>
          <TableHead>{k('col.actions')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((b) => (
          <BranchRow key={b.id} branch={b} {...actions} />
        ))}
      </TableBody>
    </Table>
  )
}

function BranchRow({
  branch: b,
  onMain,
  onToggle,
  onDelete,
}: { branch: Branch } & BranchRowActions) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.branches' })
  return (
    <TableRow>
      <TableCell className="pl-4">
        <span className="flex flex-wrap items-center gap-2">
          <Link
            to="/branches/$branchId"
            params={{ branchId: b.id }}
            className="font-semibold hover:underline"
          >
            {b.name}
          </Link>
          {b.is_main && <MainChip />}
        </span>
        <Sub>
          <span className="font-mono">{b.code}</span> · {k(`type.${b.type}`)}
        </Sub>
      </TableCell>
      <TableCell>
        {b.district ?? '—'}
        <Sub>{[b.village, b.province].filter(Boolean).join(' · ')}</Sub>
      </TableCell>
      <TableCell>
        <span className="tabular-nums">{b.phone ?? '—'}</span>
        <Sub>{b.email}</Sub>
      </TableCell>
      <TableCell>
        {k('duty.companies', { n: b.usage.companies })}
        <Sub>{k('duty.members', { n: b.usage.members })}</Sub>
      </TableCell>
      <TableCell>
        <BranchStatusChip active={b.is_active} />
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1">
          <Button asChild size="sm" variant="outline">
            <Link to="/branches/$branchId/edit" params={{ branchId: b.id }}>
              {k('edit')}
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
                <Link to="/branches/$branchId" params={{ branchId: b.id }}>
                  <Eye className="size-4" />
                  {k('view')}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem disabled={b.is_main} onSelect={() => onMain(b)}>
                <Award className="size-4" />
                {k('makeMain')}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={b.is_main}
                onSelect={() => onToggle(b)}
              >
                <Ban className="size-4" />
                {k(b.is_active ? 'deactivate' : 'activate')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={Boolean(b.delete_block)}
                onSelect={() => onDelete(b)}
              >
                <Trash2 className="size-4" />
                {k('delete')}
              </DropdownMenuItem>
              {b.delete_block && (
                <p className="m-0 px-2 pb-1.5 text-muted-foreground text-xs">
                  {k(`why.${b.delete_block}`, {
                    members: b.usage.members,
                    companies: b.usage.companies,
                  })}
                </p>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </TableCell>
    </TableRow>
  )
}
