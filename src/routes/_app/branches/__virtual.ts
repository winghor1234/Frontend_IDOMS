import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/branches/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/branches-index.tsx`),
  route('/new', `${re}/branches-new.tsx`),
  route('/$branchId', [
    index(`${re}/branch-detail.tsx`),
    route('/edit', `${re}/branch-edit.tsx`),
  ]),
])
