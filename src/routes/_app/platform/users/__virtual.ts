import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

// Pages from the redesign (`src/modules/users`); Excel import / export stay the Boilerplate ones.
const re = '../../../../modules/users/route-exports'
const boilerplate = '../../../../modules/platform/users/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/users-index.tsx`),
  route('/create', `${re}/users-create.tsx`),
  route('/import', `${boilerplate}/users-import.tsx`),
  route('/export', `${boilerplate}/users-export.tsx`),
  route('/$userId', [
    index(`${re}/user-detail.tsx`),
    route('/edit', `${re}/user-edit.tsx`),
  ]),
])
