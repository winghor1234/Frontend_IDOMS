import {
  defineVirtualSubtreeConfig,
  index,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/activity/route-exports'

export default defineVirtualSubtreeConfig([index(`${re}/activity-index.tsx`)])
