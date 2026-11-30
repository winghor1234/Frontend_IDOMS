import {
  defineVirtualSubtreeConfig,
  index,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/trash/route-exports'

export default defineVirtualSubtreeConfig([index(`${re}/trash-index.tsx`)])
