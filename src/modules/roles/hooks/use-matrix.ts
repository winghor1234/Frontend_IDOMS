import { useMemo } from 'react'
import { usePermissionCatalog } from '../api/queries'
import { allCodes, buildMatrix } from '../model/roles.rules'

/** The permission matrix for the codes the backend offers, and how many there are. */
export function useMatrix() {
  const catalog = usePermissionCatalog()
  return useMemo(() => {
    const matrix = buildMatrix((catalog.data ?? []).map((p) => p.code))
    return { matrix, total: allCodes(matrix).length, ready: catalog.isSuccess }
  }, [catalog.data, catalog.isSuccess])
}
