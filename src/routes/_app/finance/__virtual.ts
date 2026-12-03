import {
  defineVirtualSubtreeConfig,
  index,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/payments/route-exports'

export default defineVirtualSubtreeConfig([index(`${re}/finance-index.tsx`)])
