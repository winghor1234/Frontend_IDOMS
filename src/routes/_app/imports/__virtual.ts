import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/imports/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/imports-index.tsx`),
  route('/new', `${re}/imports-new.tsx`),
  route('/history', `${re}/imports-history.tsx`),
  route('/$jobId', `${re}/import-job.tsx`),
])
