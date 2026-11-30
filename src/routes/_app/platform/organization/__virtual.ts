import {
  defineVirtualSubtreeConfig,
  index,
} from '@tanstack/virtual-file-routes'

const re = '../../../../modules/platform/organizations/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/organization-index.tsx`),
])
