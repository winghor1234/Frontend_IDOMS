import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/audits/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/audits-index.tsx`),
  route('/list', `${re}/audits-list.tsx`),
  route('/new', `${re}/audit-new.tsx`),
  route('/history', `${re}/audits-history.tsx`),
  route('/criteria', [
    index(`${re}/criteria-index.tsx`),
    route('/new', `${re}/criterion-new.tsx`),
    route('/$criterionId', `${re}/criterion-edit.tsx`),
  ]),
  route('/$auditId', [
    index(`${re}/audit-detail.tsx`),
    route('/edit', `${re}/audit-edit.tsx`),
    route('/assess', `${re}/audit-assess.tsx`),
  ]),
])
