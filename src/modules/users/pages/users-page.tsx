import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { Download, Plus, Users, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { authStore } from '@/core/auth/auth-store'
import { useDebounce } from '@/core/hooks/use-debounce'
import { SimpleSelect } from '@/modules/common/components/field'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { useRoles } from '@/modules/roles/api/queries'
import { PageHeader } from '@/shared/components/layout/page-header'
import { Button } from '@/shared/components/ui/button'
import { useUserStats, useUsers } from '../api/queries'
import { AttentionBanner } from '../components/attention-banner'
import { UserTabs } from '../components/user-tabs'
import { UsersTable } from '../components/users-table'
import { useUserActions } from '../hooks/use-user-actions'
import type { UserListSearch } from '../model/types'
import { TAB_STATUS } from '../model/users.rules'

const PER = 20
const ALL = 'all'

/** ຜູ້ໃຊ້ list (design `Usr` list): attention banner, tabs, filters, table, bulk bar, pager. */
export function UsersPage() {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.users' })
  const search = useSearch({ from: '/_app/platform/users/' })
  const navigate = useNavigate({ from: '/platform/users/' })
  const setSearch = (patch: Partial<UserListSearch>) =>
    navigate({
      search: (s) => ({ ...s, page: undefined, ...patch }),
      replace: true,
    })
  const selfId = authStore((s) => s.user?.id)
  const tab = search.tab ?? 'all'
  const page = search.page ?? 1
  const q = useDebounce(search.q ?? '', 300)
  const stats = useUserStats().data
  const roles = useRoles().data ?? []
  const actions = useUserActions(selfId)
  const list = useUsers({
    limit: PER,
    offset: (page - 1) * PER,
    search: q || undefined,
    status: TAB_STATUS[tab],
    role_id: search.role,
    attention: search.attention,
  })
  const rows = list.data?.items ?? []
  const total = list.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PER))
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const picked = rows.filter((r) => selected.has(r.id))
  const roleName = roles.find((r) => r.id === search.role)?.name
  const clear = () =>
    setSearch({
      q: undefined,
      role: undefined,
      attention: undefined,
      tab: undefined,
    })

  const select = (ids: string[], on: boolean) => {
    const next = new Set(selected)
    for (const id of ids) on ? next.add(id) : next.delete(id)
    setSelected(next)
  }

  const chips = [
    search.q && {
      key: 'q',
      label: k('chip.q', { q: search.q }),
      off: { q: undefined },
    },
    roleName && {
      key: 'role',
      label: k('chip.role', { role: roleName }),
      off: { role: undefined },
    },
    search.attention && {
      key: 'attention',
      label: k(`attentionChip.${search.attention}`),
      off: { attention: undefined },
    },
  ].filter((c) => !!c)

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('title')}
        description={k('description')}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/platform/users/export">
                <Download className="mr-2 size-4" />
                {k('export')}
              </Link>
            </Button>
            <Button asChild>
              <Link to="/platform/users/create">
                <Plus className="mr-2 size-4" />
                {k('add')}
              </Link>
            </Button>
          </>
        }
      />

      <AttentionBanner
        stats={stats}
        value={search.attention}
        onPick={(a) => setSearch({ attention: a, tab: undefined })}
      />

      <section className="overflow-hidden rounded-lg border bg-card">
        <UserTabs
          stats={stats}
          value={tab}
          onChange={(t) =>
            setSearch({
              tab: t === 'all' ? undefined : t,
              attention: undefined,
            })
          }
        />
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <div className="min-w-48 flex-1">
            <SearchInput
              value={search.q ?? ''}
              onChange={(v) => setSearch({ q: v || undefined })}
              placeholder={k('search')}
            />
          </div>
          <div className="w-56">
            <SimpleSelect
              value={search.role ?? ALL}
              onChange={(v) => setSearch({ role: v === ALL ? undefined : v })}
              options={[
                { value: ALL, label: k('allRoles') },
                ...roles.map((r) => ({ value: r.id, label: r.name })),
              ]}
            />
          </div>
          <span className="ml-auto text-muted-foreground text-sm">
            {k('found', { n: total })}
          </span>
        </div>

        {chips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2">
            <span className="text-muted-foreground text-xs">
              {k('filters')}
            </span>
            {chips.map((c) => (
              <span
                key={c.key}
                className="inline-flex items-center gap-1 rounded-full border bg-muted/50 py-0.5 pr-1 pl-2.5 text-xs"
              >
                {c.label}
                <button
                  type="button"
                  aria-label={k('removeFilter')}
                  onClick={() => setSearch(c.off)}
                  className="rounded-full p-0.5 hover:bg-muted"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
            <Button size="sm" variant="ghost" onClick={clear}>
              {k('clearAll')}
            </Button>
          </div>
        )}

        {rows.length > 0 && (
          <>
            <UsersTable
              rows={rows}
              selfId={selfId}
              selected={selected}
              onSelect={select}
              actions={actions}
            />
            {picked.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-t bg-muted/40 px-4 py-2.5">
                <b className="text-sm">
                  {k('bulk.selected', { n: picked.length })}
                </b>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => actions.bulk(picked, true)}
                >
                  {k('activate')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => actions.bulk(picked, false)}
                >
                  {k('deactivate')}
                </Button>
                <span className="grow" />
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelected(new Set())}
                >
                  {k('bulk.clear')}
                </Button>
              </div>
            )}
            <div className="flex items-center justify-between gap-2 border-t px-4 py-2.5 text-muted-foreground text-sm">
              <span>
                {k('showing', {
                  from: (page - 1) * PER + 1,
                  to: (page - 1) * PER + rows.length,
                  total,
                })}
              </span>
              {pages > 1 && (
                <span className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={k('prev')}
                    disabled={page <= 1}
                    onClick={() => setSearch({ page: page - 1 })}
                  >
                    ‹
                  </Button>
                  <span className="tabular-nums">
                    {page} / {pages}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={k('next')}
                    disabled={page >= pages}
                    onClick={() => setSearch({ page: page + 1 })}
                  >
                    ›
                  </Button>
                </span>
              )}
            </div>
          </>
        )}

        {!rows.length && !list.isLoading && (
          <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
            <span className="grid size-12 place-items-center rounded-lg bg-muted">
              <Users aria-hidden className="size-5 text-muted-foreground" />
            </span>
            <h2 className="m-0 font-bold text-base">{k('empty')}</h2>
            <p className="m-0 text-muted-foreground text-sm">
              {k('emptyText')}
            </p>
            <Button variant="outline" onClick={clear}>
              {k('clearFilters')}
            </Button>
          </div>
        )}
      </section>
      {actions.dialogs}
    </div>
  )
}
