import {
  defineVirtualSubtreeConfig,
  index,
} from '@tanstack/virtual-file-routes'

// ພາບລວມ (the prototype's home) lives at /dashboard so every existing redirect lands on it.
const re = '../../../modules/projects/route-exports'

export default defineVirtualSubtreeConfig([index(`${re}/overview-index.tsx`)])
