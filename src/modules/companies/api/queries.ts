import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { projectsKeys } from '@/modules/projects/api/queries'
import type {
  PrimaryContactPayload,
  UpdateCompanyPayload,
} from '../model/types'
import { companiesApi } from './client'

/** BU-1/BU-2 duplicate check. Runs only once the user pressed "check" (`enabled`). */
export function useDuplicatesQuery(
  name: string,
  tin: string,
  enabled: boolean
) {
  return useQuery({
    queryKey: projectsKeys.duplicates(name, tin),
    queryFn: () =>
      companiesApi.duplicates({
        name: name || undefined,
        tin: tin || undefined,
      }),
    enabled: enabled && Boolean(name || tin),
  })
}

/** Company edits (section 1 company fields, section 3 contact) → refetch the project. */
export function useCompanyWrite(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (
      v:
        | { kind: 'company'; companyId: string; body: UpdateCompanyPayload }
        | { kind: 'contact'; companyId: string; body: PrimaryContactPayload }
    ) =>
      v.kind === 'company'
        ? companiesApi.update(v.companyId, v.body)
        : companiesApi.setPrimaryContact(v.companyId, v.body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: projectsKeys.detail(projectId) })
      qc.invalidateQueries({ queryKey: projectsKeys.lists() })
    },
  })
}
