import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

// Pages from the redesign (`src/modules/roles`); the trash page stays the Boilerplate one.
const re = '../../../../modules/roles/route-exports'
const boilerplate = '../../../../modules/platform/roles/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/roles-index.tsx`),
  route('/create', `${re}/roles-create.tsx`),
  route('/trash', `${boilerplate}/roles-trash.tsx`),
  route('/$roleId', [
    index(`${re}/role-detail.tsx`),
    route('/edit', `${re}/role-edit.tsx`),
  ]),
])
