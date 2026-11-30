import { Link, useNavigate } from '@tanstack/react-router'
import {
  CheckCircle2,
  KeySquare,
  Lock,
  Plus,
  PowerOff,
  Shield,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { useFormatDate } from '@/core/utils/date'
import {
  useDeleteRoleMutation,
  useDuplicateRoleMutation,
  useSetRoleStatusMutation,
} from '@/modules/platform/roles/api/mutations'
import { usePlatformRolesQuery } from '@/modules/platform/roles/api/queries'
import type { PlatformRole } from '@/modules/platform/roles/api/types'
import { ConfirmDialog } from '@/shared/components/feedback/confirm-dialog'
import { PageHeader } from '@/shared/components/layout/page-header'
import { EmptyState } from '@/shared/components/states/empty-state'
import { Button } from '@/shared/components/ui/button'
import { StatCard, StatCardGrid } from '@/shared/components/ui/stat-card'
import { DataTable } from '@/shared/table/data-table'
import { TrashLinkButton } from '@/shared/trash'
import {
  RoleListFilters,
  type RoleScope,
} from '../components/table/RoleListFilters'
import { buildRoleColumns } from '../components/table/role-columns'

export function RolesPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const formatDate = useFormatDate()
  const canManage = useCan('platform.roles.manage')

  const { data: roles = [], isLoading } = usePlatformRolesQuery()
  const deleteRole = useDeleteRoleMutation()
  const setStatus = useSetRoleStatusMutation()
  const duplicateRole = useDuplicateRoleMutation()

  const [search, setSearch] = useState('')
  const [scope, setScope] = useState<RoleScope>('all')
  const [deleteTarget, setDeleteTarget] = useState<PlatformRole | null>(null)
  const [deactivateTarget, setDeactivateTarget] = useState<PlatformRole | null>(
    null
  )
  const [statusPendingId, setStatusPendingId] = useState<string | null>(null)

  const counts = useMemo(() => {
    const system = roles.filter((r) => r.is_system).length
    const active = roles.filter((r) => r.is_active).length
    return {
      total: roles.length,
      system,
      custom: roles.length - system,
      active,
      inactive: roles.length - active,
    }
  }, [roles])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return roles.filter((r) => {
      if (scope === 'system' && !r.is_system) return false
      if (scope === 'custom' && r.is_system) return false
      if (scope === 'active' && !r.is_active) return false
      if (scope === 'inactive' && r.is_active) return false
      if (q && !`${r.name} ${r.description ?? ''}`.toLowerCase().includes(q)) {
        return false
      }
      return true
    })
  }, [roles, scope, search])

  const hasActiveFilters = search.trim() !== '' || scope !== 'all'

  function clearFilters() {
    setSearch('')
    setScope('all')
  }

  async function doToggleStatus(role: PlatformRole, next: boolean) {
    setStatusPendingId(role.id)
    try {
      await setStatus.mutateAsync({ id: role.id, is_active: next })
      toast.success(
        next
          ? t('roles.list.toast.activated', { name: role.name })
          : t('roles.list.toast.deactivated', { name: role.name })
      )
    } catch {
      toast.error(t('roles.list.toast.statusFailed'))
    } finally {
      setStatusPendingId(null)
      setDeactivateTarget(null)
    }
  }

  function handleToggleStatus(role: PlatformRole) {
    const next = !role.is_active
    // Deactivating a role that still has members deserves a confirmation.
    if (!next && (role.member_count ?? 0) > 0) {
      setDeactivateTarget(role)
      return
    }
    void doToggleStatus(role, next)
  }

  async function handleDuplicate(role: PlatformRole) {
    const existing = new Set(roles.map((r) => r.name))
    const base = t('roles.list.duplicate.copyOf', { name: role.name })
    let name = base
    let i = 2
    while (existing.has(name)) {
      name = `${base} (${i})`
      i += 1
    }
    name = name.slice(0, 80)
    try {
      const created = await duplicateRole.mutateAsync({ name, source: role })
      toast.success(t('roles.list.toast.duplicated', { name: created.name }))
      void navigate({
        to: '/platform/roles/$roleId/edit',
        params: { roleId: created.id },
      })
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : t('roles.list.toast.duplicateFailed')
      )
    }
  }

  async function handleCopyId(role: PlatformRole) {
    try {
      await navigator.clipboard.writeText(role.id)
      toast.success(t('roles.list.toast.idCopied'))
    } catch {
      // Clipboard access can be blocked; failing silently is acceptable here.
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    try {
      await deleteRole.mutateAsync(deleteTarget.id)
      toast.success(t('roles.list.toast.deleted'))
      setDeleteTarget(null)
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : t('roles.list.toast.deleteFailed')
      )
    }
  }

  const columns = buildRoleColumns({
    t,
    canManage,
    statusPendingId,
    formatDate,
    onView: (role) =>
      void navigate({
        to: '/platform/roles/$roleId',
        params: { roleId: role.id },
      }),
    onEdit: (role) =>
      void navigate({
        to: '/platform/roles/$roleId/edit',
        params: { roleId: role.id },
      }),
    onDuplicate: (role) => void handleDuplicate(role),
    onToggleStatus: handleToggleStatus,
    onCopyId: (role) => void handleCopyId(role),
    onDelete: (role) => setDeleteTarget(role),
  })

  const createButton = canManage ? (
    <Button size="sm" asChild>
      <Link to="/platform/roles/create">
        <Plus className="mr-2 h-4 w-4" />
        {t('roles.list.newCta')}
      </Link>
    </Button>
  ) : null

  // The empty state offers `createButton` alone; only the page header carries Trash.
  const headerActions = (
    <div className="flex flex-wrap items-center gap-2">
      {/* Outside the `canManage` gate on purpose: Trash is gated on `modules.restore`,
          which a role may hold without holding role-management rights. */}
      <TrashLinkButton resource="roles" to="/platform/roles/trash" />
      {createButton}
    </div>
  )

  const isFirstRunEmpty = roles.length === 0 && !isLoading

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('roles.list.title')}
        description={t('roles.list.description')}
        icon={<Shield />}
        actions={headerActions}
      />

      <StatCardGrid className="lg:grid-cols-5">
        <StatCard
          label={t('roles.list.stats.all')}
          value={counts.total}
          icon={<Shield />}
          isLoading={isLoading}
          active={scope === 'all'}
          onSelect={() => setScope('all')}
          selectLabel={t('roles.list.stats.all')}
        />
        <StatCard
          label={t('roles.list.stats.system')}
          value={counts.system}
          icon={<Lock />}
          isLoading={isLoading}
          active={scope === 'system'}
          onSelect={() => setScope('system')}
          selectLabel={t('roles.list.stats.system')}
        />
        <StatCard
          label={t('roles.list.stats.custom')}
          value={counts.custom}
          icon={<KeySquare />}
          accent="primary"
          isLoading={isLoading}
          active={scope === 'custom'}
          onSelect={() => setScope('custom')}
          selectLabel={t('roles.list.stats.custom')}
        />
        <StatCard
          label={t('roles.list.stats.active')}
          value={counts.active}
          icon={<CheckCircle2 />}
          accent="success"
          isLoading={isLoading}
          active={scope === 'active'}
          onSelect={() => setScope('active')}
          selectLabel={t('roles.list.stats.active')}
        />
        <StatCard
          label={t('roles.list.stats.inactive')}
          value={counts.inactive}
          icon={<PowerOff />}
          accent={counts.inactive > 0 ? 'warning' : 'default'}
          isLoading={isLoading}
          active={scope === 'inactive'}
          onSelect={() => setScope('inactive')}
          selectLabel={t('roles.list.stats.inactive')}
        />
      </StatCardGrid>

      {isFirstRunEmpty ? (
        <EmptyState
          icon={<Shield className="h-10 w-10" />}
          title={t('roles.list.empty.title')}
          description={t('roles.list.empty.description')}
          action={createButton}
        />
      ) : (
        <>
          <RoleListFilters
            search={search}
            onSearchChange={setSearch}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={clearFilters}
            total={filtered.length}
          />

          {!isLoading && filtered.length === 0 ? (
            <EmptyState
              icon={<Shield className="h-10 w-10" />}
              title={t('roles.list.empty.noResultsTitle')}
              description={t('roles.list.empty.noResultsDescription')}
              action={
                <Button size="sm" variant="outline" onClick={clearFilters}>
                  {t('roles.list.empty.clearFilters')}
                </Button>
              }
            />
          ) : (
            <DataTable
              columns={columns}
              data={filtered}
              isLoading={isLoading}
              totalCount={filtered.length}
              keyExtractor={(r) => r.id}
              emptyMessage={t('roles.list.empty.noResultsTitle')}
            />
          )}
        </>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={t('roles.list.confirm.deleteTitle')}
        description={
          deleteTarget
            ? t('roles.list.confirm.deleteDescription', {
                name: deleteTarget.name,
              })
            : ''
        }
        confirmLabel={t('roles.list.confirm.deleteConfirm')}
        isLoading={deleteRole.isPending}
        onConfirm={handleDelete}
      />

      <ConfirmDialog
        open={!!deactivateTarget}
        onOpenChange={(o) => !o && setDeactivateTarget(null)}
        title={
          deactivateTarget
            ? t('roles.list.confirm.deactivateTitle', {
                name: deactivateTarget.name,
              })
            : ''
        }
        description={
          deactivateTarget
            ? t('roles.list.confirm.deactivateDescription', {
                count: deactivateTarget.member_count ?? 0,
              })
            : ''
        }
        confirmLabel={t('roles.list.confirm.deactivateConfirm')}
        isLoading={statusPendingId === deactivateTarget?.id}
        onConfirm={() =>
          deactivateTarget && void doToggleStatus(deactivateTarget, false)
        }
      />
    </div>
  )
}
