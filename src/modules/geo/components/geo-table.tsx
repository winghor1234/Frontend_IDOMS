import { Link } from '@tanstack/react-router'
import { Archive, Eye, MoreHorizontal, Trash2 } from 'lucide-react'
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
import { useUsageText } from '../hooks/use-usage-text'
import type { GeoArea, GeoLevel } from '../model/types'
import { GeoStatusChip } from './geo-status-chip'

/** The design's area table: name, code, parent, child / business counts, status, actions. */
export function GeoTable({
  level,
  rows,
  onToggle,
  onDelete,
}: {
  level: GeoLevel
  rows: GeoArea[]
  onToggle: (a: GeoArea) => void
  onDelete: (a: GeoArea) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.geo' })
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-4">{k(`level.${level}`)}</TableHead>
          <TableHead>{k('col.code')}</TableHead>
          <TableHead>{k('col.parent')}</TableHead>
          <TableHead className="text-right">
            {k(`col.children.${level}`)}
          </TableHead>
          <TableHead className="text-right">{k('col.businesses')}</TableHead>
          <TableHead>{k('col.status')}</TableHead>
          <TableHead>{k('col.actions')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((a) => (
          <GeoRow key={a.id} area={a} onToggle={onToggle} onDelete={onDelete} />
        ))}
      </TableBody>
    </Table>
  )
}

function GeoRow({
  area: a,
  onToggle,
  onDelete,
}: {
  area: GeoArea
  onToggle: (a: GeoArea) => void
  onDelete: (a: GeoArea) => void
}) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.geo' })
  const why = useUsageText()
  return (
    <TableRow>
      <TableCell className="pl-4">
        <Link
          to="/geo/$areaId"
          params={{ areaId: a.id }}
          className="font-semibold hover:underline"
        >
          {a.name_lo}
        </Link>
        {a.name_en && (
          <span className="block text-muted-foreground text-sm">
            {a.name_en}
          </span>
        )}
      </TableCell>
      <TableCell className="font-mono text-sm">{a.code}</TableCell>
      <TableCell>{a.parent_name ?? k('country')}</TableCell>
      <TableCell className="text-right tabular-nums">
        {a.level === 'VILLAGE' ? '—' : a.usage.children}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {a.usage.projects}
      </TableCell>
      <TableCell>
        <GeoStatusChip active={a.is_active} />
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1">
          <Button asChild size="sm" variant="outline">
            <Link to="/geo/$areaId/edit" params={{ areaId: a.id }}>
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
                <Link to="/geo/$areaId" params={{ areaId: a.id }}>
                  <Eye className="size-4" />
                  {k('view')}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onToggle(a)}>
                <Archive className="size-4" />
                {k(a.is_active ? 'deactivate' : 'activate')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={a.in_use}
                onSelect={() => onDelete(a)}
              >
                <Trash2 className="size-4" />
                {k('delete')}
              </DropdownMenuItem>
              {a.in_use && (
                <p className="m-0 px-2 pb-1.5 text-muted-foreground text-xs">
                  {why(a.usage)}
                </p>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </TableCell>
    </TableRow>
  )
}
