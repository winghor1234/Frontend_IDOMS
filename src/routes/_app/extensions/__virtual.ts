import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/extensions/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/extensions-index.tsx`),
  route('/new', `${re}/extension-new.tsx`),
  route('/$extensionId', `${re}/extension-detail.tsx`),
])
