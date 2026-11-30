import {
  defineVirtualSubtreeConfig,
  index,
} from '@tanstack/virtual-file-routes'

const re = '../../../../modules/platform/audit-logs/route-exports'

export default defineVirtualSubtreeConfig([index(`${re}/audit-logs-index.tsx`)])
