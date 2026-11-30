import {
  defineVirtualSubtreeConfig,
  index,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/projects/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/soon-certificates.tsx`),
])
