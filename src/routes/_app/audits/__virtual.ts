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
  route('/criteria', `${re}/criteria-index.tsx`),
  route('/criteria/new', `${re}/criterion-new.tsx`),
  route('/criteria/$criterionId', `${re}/criterion-edit.tsx`),
  route('/$auditId', `${re}/audit-detail.tsx`),
  route('/$auditId/edit', `${re}/audit-edit.tsx`),
  route('/$auditId/assess', `${re}/audit-assess.tsx`),
])
