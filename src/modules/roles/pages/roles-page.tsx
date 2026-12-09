import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { KeyRound, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { PageHeader } from '@/shared/components/layout/page-header'
import { Button } from '@/shared/components/ui/button'
import { useRoles } from '../api/queries'
import { RoleTabs } from '../components/role-tabs'
import { RolesTable } from '../components/roles-table'
import { useMatrix } from '../hooks/use-matrix'
import { useRoleActions } from '../hooks/use-role-actions'
import { inTab, matchesQuery } from '../model/roles.rules'
import type { RoleListSearch } from '../model/types'

/** ບົດບາດ ແລະສິດ list (design `Rol` list): tabs with counts, search, the role table. */
export function RolesPage() {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.roles' })
  const search = useSearch({ from: '/_app/platform/roles/' })
  const navigate = useNavigate({ from: '/platform/roles/' })
  const setSearch = (patch: Partial<RoleListSearch>) =>
    navigate({ search: (s) => ({ ...s, ...patch }), replace: true })
  const tab = search.tab ?? 'all'
  const roles = useRoles()
  const { matrix, total } = useMatrix()
  const actions = useRoleActions()
  const all = roles.data ?? []
  const rows = all.filter(
    (r) => inTab(r, tab) && matchesQuery(r, search.q ?? '')
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('title')}
        description={k('description')}
        actions={
          <Button asChild>
            <Link to="/platform/roles/create">
              <Plus className="mr-2 size-4" />
              {k('create')}
            </Link>
          </Button>
        }
      />

      <section className="overflow-hidden rounded-lg border bg-card">
        <RoleTabs
          roles={all}
          value={tab}
          onChange={(t) => setSearch({ tab: t === 'all' ? undefined : t })}
        />
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <div className="min-w-48 max-w-96 flex-1">
            <SearchInput
              value={search.q ?? ''}
              onChange={(v) => setSearch({ q: v || undefined })}
              placeholder={k('search')}
            />
          </div>
          <span className="ml-auto text-muted-foreground text-sm">
            {k('found', { n: rows.length })}
          </span>
        </div>

        {rows.length > 0 && (
          <RolesTable
            rows={rows}
            matrix={matrix}
            total={total}
            onToggle={actions.askToggle}
            onDelete={actions.askDelete}
          />
        )}

        {!rows.length && !roles.isLoading && (
          <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
            <span className="grid size-12 place-items-center rounded-lg bg-muted">
              <KeyRound aria-hidden className="size-5 text-muted-foreground" />
            </span>
            <h2 className="m-0 font-bold text-base">{k('empty')}</h2>
            <p className="m-0 text-muted-foreground text-sm">
              {k('emptyText')}
            </p>
            <Button
              variant="outline"
              onClick={() => setSearch({ q: undefined, tab: undefined })}
            >
              {k('showAll')}
            </Button>
          </div>
        )}
      </section>
      {actions.dialog}
    </div>
  )
}
