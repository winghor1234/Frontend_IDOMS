import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/approvals/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/approvals-index.tsx`),
  route('/history', `${re}/approvals-history.tsx`),
  route('/$requestId', `${re}/approvals-detail.tsx`),
])
