import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/certificates/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/certificates-index.tsx`),
  route('/$certificateId', `${re}/certificates-detail.tsx`),
])
