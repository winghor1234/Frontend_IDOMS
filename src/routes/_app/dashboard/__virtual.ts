import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

// ພາບລວມ (the prototype's home) lives at /dashboard so every existing redirect lands on it.
const re = '../../../modules/overview/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/overview-index.tsx`),
  route('/tasks', `${re}/tasks.tsx`),
])
