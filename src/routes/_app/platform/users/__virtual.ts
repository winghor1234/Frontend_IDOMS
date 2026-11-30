import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

const re = '../../../../modules/platform/users/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/users-index.tsx`),
  route('/create', `${re}/users-create.tsx`),
  route('/import', `${re}/users-import.tsx`),
  route('/export', `${re}/users-export.tsx`),
  route('/$userId', [
    index(`${re}/user-detail-index.tsx`),
    route('/edit', `${re}/user-edit.tsx`),
  ]),
])
