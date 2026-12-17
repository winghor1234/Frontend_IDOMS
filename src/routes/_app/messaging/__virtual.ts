import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/messaging/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/messaging-index.tsx`),
  route('/new', `${re}/messaging-new.tsx`),
  route('/history', [
    index(`${re}/messaging-history.tsx`),
    route('/failed', `${re}/messaging-failed.tsx`),
    route('/$messageId', [
      index(`${re}/message-detail.tsx`),
      route('/edit', `${re}/message-edit.tsx`),
    ]),
  ]),
  route('/templates', [
    index(`${re}/templates-index.tsx`),
    route('/new', `${re}/template-new.tsx`),
    route('/$templateId', `${re}/template-edit.tsx`),
  ]),
  route('/settings', [
    index(`${re}/rules.tsx`),
    route('/channels', `${re}/channels.tsx`),
  ]),
])
