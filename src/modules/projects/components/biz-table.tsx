import { Link } from '@tanstack/react-router'
import {
  Ban,
  ClipboardCheck,
  FilePlus2,
  MoreHorizontal,
  Pencil,
  Power,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useCan } from '@/core/permissions/permission-hooks'
import { cn } from '@/core/utils/cn'
import { dmy, kip } from '@/modules/common/model/constants'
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
import { daysLeft, isExpiring } from '../model/biz.rules'
import type { ProjectListItem } from '../model/types'
import { ComplianceChip, ProjectStatusChip } from './project-status-chip'

export interface BizRowActions {
  onCreateObligation: (p: ProjectListItem) => void
  onSuspend: (p: ProjectListItem) => void
  onReactivate: (p: ProjectListItem) => void
}

const Sub = ({ children }: { children: React.ReactNode }) => (
  <span className="block text-muted-foreground text-xs">{children}</span>
)

/** The design's business table: tick, business, place, compliance, licence, owed, actions. */
export function BizTable({
  rows,
  selected,
  onToggle,
  onToggleAll,
  desc,
  onSort,
  ...actions
}: {
  rows: ProjectListItem[]
  selected: ReadonlySet<string>
  onToggle: (id: string) => void
  onToggleAll: (on: boolean) => void
  desc: boolean
  onSort: () => void
} & BizRowActions) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.list',
  })
  const allOn = rows.length > 0 && rows.every((r) => selected.has(r.id))
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10 pl-4">
            <Checkbox
              aria-label={t('modules.common.list.selectAll')}
              checked={allOn}
              onCheckedChange={(v) => onToggleAll(v === true)}
            />
          </TableHead>
          <TableHead aria-sort={desc ? 'descending' : 'ascending'}>
            <button type="button" className="font-semibold" onClick={onSort}>
              {k('col.business')} {desc ? '▼' : '▲'}
            </button>
          </TableHead>
          <TableHead>{k('col.place')}</TableHead>
          <TableHead>{k('col.compliance')}</TableHead>
          <TableHead>{k('col.license')}</TableHead>
          <TableHead className="text-right">{k('col.owed')}</TableHead>
          <TableHead>{k('col.actions')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((p) => (
          <BizRow
            key={p.id}
            p={p}
            on={selected.has(p.id)}
            onToggle={onToggle}
            {...actions}
          />
        ))}
      </TableBody>
    </Table>
  )
}

function BizRow({
  p,
  on,
  onToggle,
  ...actions
}: {
  p: ProjectListItem
  on: boolean
  onToggle: (id: string) => void
} & BizRowActions) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.list',
  })
  const days = daysLeft(p.license_expiry_date)
  const owed = Number(p.owed)
  return (
    <TableRow className={cn(on && 'bg-primary/5')}>
      <TableCell className="pl-4">
        <Checkbox
          aria-label={t('modules.common.list.select', { name: p.company.name })}
          checked={on}
          onCheckedChange={() => onToggle(p.id)}
        />
      </TableCell>
      <TableCell className="max-w-72 whitespace-normal">
        <span className="flex flex-wrap items-center gap-2">
          <Link
            to="/projects/$projectId"
            params={{ projectId: p.id }}
            className="font-semibold hover:underline"
          >
            {p.company.name}
          </Link>
          {p.status !== 'ACTIVE' && <ProjectStatusChip status={p.status} />}
        </span>
        <Sub>
          {t('modules.common.tin')} {p.company.tin} ·{' '}
          {t(`modules.projects.sector.${p.sector}`)}
        </Sub>
      </TableCell>
      <TableCell>
        {p.district ?? '—'}
        <Sub>{p.province}</Sub>
      </TableCell>
      <TableCell>
        <ComplianceChip compliance={p.compliance} />
      </TableCell>
      <TableCell>
        <span className="tabular-nums">{dmy(p.license_expiry_date)}</span>
        {isExpiring(days) && (
          <Sub>
            <span className="text-(--tone-warn)">
              {days !== null && days < 0
                ? k('expired')
                : k('daysLeft', { count: days ?? 0 })}
            </span>
          </Sub>
        )}
      </TableCell>
      <TableCell
        className={cn(
          'text-right font-semibold tabular-nums',
          owed > 0 && 'text-(--tone-bad)'
        )}
      >
        {kip(owed)}
      </TableCell>
      <TableCell>
        <RowMenu p={p} {...actions} />
      </TableCell>
    </TableRow>
  )
}

function RowMenu({
  p,
  onCreateObligation,
  onSuspend,
  onReactivate,
}: { p: ProjectListItem } & BizRowActions) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.list',
  })
  const canManage = useCan('projects.manage')
  const canCreate = useCan('obligations.manage')
  const canAudit = useCan('audits.manage')
  const auditable = p.status === 'ACTIVE' || p.status === 'SUSPENDED'
  return (
    <div className="flex items-center gap-1">
      <Button asChild size="sm" variant="outline">
        <Link to="/projects/$projectId" params={{ projectId: p.id }}>
          {k('view')}
        </Link>
      </Button>
      {(canManage || canCreate || canAudit) && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" aria-label={k('more')}>
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {canManage && p.status !== 'CLOSED' && (
              <DropdownMenuItem asChild>
                <Link
                  to="/projects/$projectId/edit"
                  params={{ projectId: p.id }}
                >
                  <Pencil className="size-4" />
                  {k('edit')}
                </Link>
              </DropdownMenuItem>
            )}
            {canCreate && (
              <DropdownMenuItem
                disabled={p.status !== 'ACTIVE'}
                onSelect={() => onCreateObligation(p)}
              >
                <FilePlus2 className="size-4" />
                {k('createObligation')}
              </DropdownMenuItem>
            )}
            {canAudit && auditable && (
              <DropdownMenuItem asChild>
                <Link
                  to="/audits/new"
                  search={{ project: p.id, label: p.company.name }}
                >
                  <ClipboardCheck className="size-4" />
                  {k('openAudit')}
                </Link>
              </DropdownMenuItem>
            )}
            {canManage && p.status === 'ACTIVE' && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => onSuspend(p)}
                >
                  <Ban className="size-4" />
                  {k('suspend')}
                </DropdownMenuItem>
              </>
            )}
            {canManage && p.status === 'SUSPENDED' && (
              <DropdownMenuItem onSelect={() => onReactivate(p)}>
                <Power className="size-4" />
                {k('reactivate')}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  )
}
