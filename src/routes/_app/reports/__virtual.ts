import {
  defineVirtualSubtreeConfig,
  index,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/reports/route-exports'

export default defineVirtualSubtreeConfig([index(`${re}/reports-index.tsx`)])
