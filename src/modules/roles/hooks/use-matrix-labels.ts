import { useTranslation } from 'react-i18next'
import type { Action } from '../model/permission-map'
import type { MatrixRow } from '../model/roles.rules'

/** Lao / English names for matrix areas, rows and action columns. */
export function useMatrixLabels() {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.roles' })
  return {
    area: (key: string) => k(`area.${key}`),
    row: (row: MatrixRow) => row.code ?? k(`res.${row.key}`),
    action: (a: Action) => k(`act.${a}`),
  }
}
