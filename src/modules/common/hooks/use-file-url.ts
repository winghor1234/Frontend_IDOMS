import { useQuery } from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import { filesApi } from '../api/files'

/** The signed URL of an uploaded file (for an inline preview); refreshed before it expires. */
export function useFileUrl(fileId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: [...moduleKey('files'), fileId],
    queryFn: () => filesApi.get(fileId as string),
    enabled: Boolean(fileId) && enabled,
    staleTime: 5 * 60_000,
    select: (f) => f.url,
  })
}
