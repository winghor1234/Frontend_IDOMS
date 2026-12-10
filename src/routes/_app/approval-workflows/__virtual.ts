import {
  defineVirtualSubtreeConfig,
  index,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/approval-workflows/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/approval-workflows-index.tsx`),
])
