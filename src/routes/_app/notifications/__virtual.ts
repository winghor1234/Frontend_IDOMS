import {
  defineVirtualSubtreeConfig,
  index,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/notifications/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/notifications-index.tsx`),
])
