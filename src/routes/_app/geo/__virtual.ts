import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/geo/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/geo-index.tsx`),
  route('/new', `${re}/geo-new.tsx`),
  route('/$areaId', `${re}/geo-detail.tsx`),
  route('/$areaId/edit', `${re}/geo-edit.tsx`),
])
