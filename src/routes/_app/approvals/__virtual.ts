import {
  defineVirtualSubtreeConfig,
  index,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/approvals/route-exports'

export default defineVirtualSubtreeConfig([index(`${re}/approvals-index.tsx`)])
