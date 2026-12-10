import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/obligations/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/obligations-index.tsx`),
  route('/track', `${re}/obligations-track.tsx`),
  route('/new', `${re}/obligations-new.tsx`),
  route('/$obligationId', `${re}/obligations-detail.tsx`),
  route('/$obligationId/edit', `${re}/obligations-edit.tsx`),
])
