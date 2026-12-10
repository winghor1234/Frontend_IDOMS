import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { Building2, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useDebounce } from '@/core/hooks/use-debounce'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { PageHeader } from '@/shared/components/layout/page-header'
import { Button } from '@/shared/components/ui/button'
import { useBranches } from '../api/queries'
import { BranchTabs } from '../components/branch-tabs'
import { BranchesTable } from '../components/branches-table'
import { useBranchActions } from '../hooks/use-branch-actions'
import { sortByName } from '../model/branches.rules'
import type { BranchListSearch } from '../model/types'

/** ສາຂາ list (design `Br` list): status tabs, search, the branch table. */
export function BranchesPage() {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.branches' })
  const search = useSearch({ from: '/_app/branches/' })
  const navigate = useNavigate({ from: '/branches/' })
  const setSearch = (patch: Partial<BranchListSearch>) =>
    navigate({ search: (s) => ({ ...s, ...patch }), replace: true })
  const tab = search.tab ?? 'active'
  const q = useDebounce(search.q?.trim() ?? '', 300)
  const list = useBranches(tab, q || undefined)
  const actions = useBranchActions()
  const rows = sortByName(list.data?.items ?? [], Boolean(search.desc))
  const total = list.data?.counts.all ?? 0

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('title')}
        description={k('description')}
        actions={
          <Button asChild>
            <Link to="/branches/new">
              <Plus className="mr-2 size-4" />
              {k('add')}
            </Link>
          </Button>
        }
      />

      <section className="overflow-hidden rounded-lg border bg-card">
        <BranchTabs
          counts={list.data?.counts}
          value={tab}
          onChange={(t) => setSearch({ tab: t === 'active' ? undefined : t })}
        />
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <div className="min-w-48 flex-1">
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
          <>
            <BranchesTable
              rows={rows}
              desc={Boolean(search.desc)}
              onSort={() => setSearch({ desc: search.desc ? undefined : true })}
              onMain={actions.askMain}
              onToggle={actions.askToggle}
              onDelete={actions.askDelete}
            />
            <div className="border-t px-4 py-2.5 text-muted-foreground text-sm">
              {k('shown', { n: rows.length, total })}
            </div>
          </>
        )}

        {!rows.length && !list.isLoading && (
          <EmptyState
            q={q}
            tab={tab}
            onClear={() => setSearch({ q: undefined })}
          />
        )}
      </section>
      {actions.dialog}
    </div>
  )
}

function EmptyState({
  q,
  tab,
  onClear,
}: {
  q: string
  tab: string
  onClear: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.branches',
  })
  const title = q
    ? k('empty.search')
    : k(tab === 'inactive' ? 'empty.inactive' : 'empty.title')
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-lg bg-muted">
        <Building2 aria-hidden className="size-5 text-muted-foreground" />
      </span>
      <h2 className="m-0 font-bold text-base">{title}</h2>
      <p className="m-0 text-muted-foreground text-sm">
        {q ? k('empty.searchText', { q }) : k('empty.text')}
      </p>
      <div className="flex gap-2">
        {q && (
          <Button variant="outline" onClick={onClear}>
            {k('empty.clear')}
          </Button>
        )}
        <Button asChild>
          <Link to="/branches/new">{k('add')}</Link>
        </Button>
      </div>
    </div>
  )
}
