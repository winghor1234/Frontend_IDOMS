import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

const re = '../../../../modules/platform/roles/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/roles-index.tsx`),
  route('/create', `${re}/roles-create.tsx`),
  route('/trash', `${re}/roles-trash.tsx`),
  route('/$roleId', [
    index(`${re}/role-detail-index.tsx`),
    route('/edit', `${re}/roleId-edit.tsx`),
  ]),
])
