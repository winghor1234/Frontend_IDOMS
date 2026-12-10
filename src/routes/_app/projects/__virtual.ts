import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/projects/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/projects-index.tsx`),
  route('/register', `${re}/projects-register.tsx`),
  route('/$projectId', `${re}/projects-detail.tsx`),
  route('/$projectId/edit', `${re}/projects-edit.tsx`),
])
