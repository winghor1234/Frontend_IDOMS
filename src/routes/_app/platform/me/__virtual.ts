import {
  defineVirtualSubtreeConfig,
  index,
} from '@tanstack/virtual-file-routes'

const re = '../../../../modules/platform/me/route-exports'

export default defineVirtualSubtreeConfig([index(`${re}/profile-index.tsx`)])
