import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import { useDebounce } from '@/core/hooks/use-debounce'
import type { BranchTab } from '../model/types'
import { branchesApi } from './client'

export const branchesKeys = {
  all: moduleKey('branches'),
  list: (tab: BranchTab, q?: string) =>
    [...branchesKeys.all, 'list', tab, q ?? null] as const,
  options: (mine: boolean) => [...branchesKeys.all, 'options', mine] as const,
  check: (code: string, excludeId?: string) =>
    [...branchesKeys.all, 'check', code, excludeId ?? null] as const,
  detail: (id: string) => [...branchesKeys.all, 'detail', id] as const,
}

export function useBranches(tab: BranchTab, q?: string) {
  return useQuery({
    queryKey: branchesKeys.list(tab, q),
    queryFn: () => branchesApi.list(tab, q),
    placeholderData: keepPreviousData,
  })
}

/** Active branches for a picker (staff form; registration passes `mine`). */
export function useBranchOptions(mine = false) {
  return useQuery({
    queryKey: branchesKeys.options(mine),
    queryFn: () => branchesApi.options(mine),
    staleTime: 5 * 60_000,
  })
}

export function useBranch(id: string) {
  return useQuery({
    queryKey: branchesKeys.detail(id),
    queryFn: () => branchesApi.get(id),
    enabled: Boolean(id),
  })
}

/** Is the typed code taken (and by which branch)? Debounced, so it follows typing. */
export function useBranchCheck(code: string, excludeId?: string) {
  const c = useDebounce(code.trim(), 300)
  return useQuery({
    queryKey: branchesKeys.check(c, excludeId),
    queryFn: () => branchesApi.check(c, excludeId),
    enabled: Boolean(c),
    placeholderData: keepPreviousData,
  })
}

/**
 * Any branch write. Refreshes every branch view, and the staff lists (they show the branch
 * name and are counted per branch).
 */
export function useBranchWrite<A, R>(fn: (args: A) => Promise<R>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: branchesKeys.all })
      qc.invalidateQueries({ queryKey: ['users'] })
    },
  })
}
