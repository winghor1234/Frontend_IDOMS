import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/reports/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/reports-index.tsx`),
  route('/view', `${re}/reports-view.tsx`),
  route('/preview', `${re}/reports-preview.tsx`),
  route('/exports', `${re}/reports-exports.tsx`),
])
