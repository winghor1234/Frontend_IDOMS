import {
  defineVirtualSubtreeConfig,
  index,
  route,
} from '@tanstack/virtual-file-routes'

const re = '../../../modules/periods/route-exports'

export default defineVirtualSubtreeConfig([
  index(`${re}/periods-index.tsx`),
  route('/new', `${re}/period-new.tsx`),
  route('/annual', `${re}/periods-annual.tsx`),
  route('/calendar', `${re}/periods-calendar.tsx`),
  route('/reminders', `${re}/periods-reminders.tsx`),
  route('/$periodId', [
    index(`${re}/period-detail.tsx`),
    route('/edit', `${re}/period-edit.tsx`),
  ]),
])
