import {
  defineVirtualSubtreeConfig,
  index,
} from '@tanstack/virtual-file-routes'

const re = '../../../../modules/platform/languages/route-exports'

export default defineVirtualSubtreeConfig([index(`${re}/languages-index.tsx`)])
