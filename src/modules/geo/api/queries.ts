import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import { useDebounce } from '@/core/hooks/use-debounce'
import { projectsKeys } from '@/modules/projects/api/queries'
import type {
  GeoAreaPayload,
  GeoCheckParams,
  GeoLevel,
  GeoListParams,
} from '../model/types'
import { geoApi } from './client'

export const geoKeys = {
  all: moduleKey('geo'),
  options: (level: GeoLevel, parentId?: string) =>
    [...geoKeys.all, 'options', level, parentId ?? null] as const,
  list: (params: GeoListParams) => [...geoKeys.all, 'list', params] as const,
  summary: () => [...geoKeys.all, 'summary'] as const,
  check: (params: GeoCheckParams) => [...geoKeys.all, 'check', params] as const,
  detail: (id: string) => [...geoKeys.all, 'detail', id] as const,
  nextCode: (level: GeoLevel, parentId: string) =>
    [...geoKeys.all, 'next-code', level, parentId] as const,
}

/**
 * Active areas of one level for a picker. A lower level waits for its parent unless `all`
 * (e.g. every district, grouped by province).
 */
export function useGeoOptions(level: GeoLevel, parentId?: string, all = false) {
  return useQuery({
    queryKey: geoKeys.options(level, parentId),
    queryFn: () => geoApi.options(level, parentId).then((r) => r.items),
    enabled: all || level === 'PROVINCE' || Boolean(parentId),
    staleTime: 5 * 60_000,
  })
}

export function useGeoList(params: GeoListParams) {
  return useQuery({
    queryKey: geoKeys.list(params),
    queryFn: () => geoApi.list(params),
    placeholderData: keepPreviousData,
  })
}

/** Is the typed code / Lao name already used? Debounced, so it follows typing. */
export function useGeoCheck(params: GeoCheckParams) {
  // Debounce a string: a fresh params object each render would restart the timer forever.
  const p: GeoCheckParams = JSON.parse(useDebounce(JSON.stringify(params), 300))
  return useQuery({
    queryKey: geoKeys.check(p),
    queryFn: () => geoApi.check(p),
    enabled: Boolean(p.code || p.name_lo),
    placeholderData: keepPreviousData,
  })
}

/** The code a new area under this parent will get (shown read-only on the add form). */
export function useGeoNextCode(
  level: GeoLevel,
  parentId: string,
  enabled: boolean
) {
  return useQuery({
    queryKey: geoKeys.nextCode(level, parentId),
    queryFn: () => geoApi.nextCode(level, parentId || undefined),
    enabled,
  })
}

export function useGeoSummary() {
  return useQuery({ queryKey: geoKeys.summary(), queryFn: geoApi.summary })
}

export function useGeoArea(id: string) {
  return useQuery({
    queryKey: geoKeys.detail(id),
    queryFn: () => geoApi.get(id),
    enabled: Boolean(id),
  })
}

/**
 * Create / edit / delete. Every write refreshes the geo lists and pickers; a rename also
 * changes the place labels shown on projects.
 */
export function useGeoWrite() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (
      v:
        | { kind: 'create'; body: GeoAreaPayload }
        | { kind: 'update'; id: string; body: Partial<GeoAreaPayload> }
        | { kind: 'remove'; id: string }
    ) =>
      v.kind === 'create'
        ? geoApi.create(v.body)
        : v.kind === 'update'
          ? geoApi.update(v.id, v.body)
          : geoApi.remove(v.id).then(() => null),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: geoKeys.all })
      qc.invalidateQueries({ queryKey: projectsKeys.all })
    },
  })
}
