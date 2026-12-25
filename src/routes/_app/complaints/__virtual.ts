import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/complaints/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/complaints-index.tsx`),
  route('/list', `${re}/complaints-list.tsx`),
  route('/new', `${re}/complaint-new.tsx`),
  route('/report', `${re}/complaint-report.tsx`),
  route('/$complaintId', [
    index(`${re}/complaint-detail.tsx`),
    route('/edit', `${re}/complaint-edit.tsx`),
  ]),
])
