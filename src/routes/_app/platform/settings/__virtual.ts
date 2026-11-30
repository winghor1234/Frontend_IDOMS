import {
  defineVirtualSubtreeConfig,
  index,
  layout,
  route,
} from '@tanstack/virtual-file-routes'

const re = '../../../../modules/platform/organizations/route-exports'

export default defineVirtualSubtreeConfig([
  layout(`${re}/settings-layout.tsx`, [
    index(`${re}/settings-index.tsx`),
    route('/$section', `${re}/settings-section.tsx`),
  ]),
])
