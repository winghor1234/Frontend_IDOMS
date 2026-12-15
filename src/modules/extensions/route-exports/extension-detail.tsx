import { createFileRoute } from '@tanstack/react-router'

import { ExtensionDetailPage } from '../pages/extension-detail-page'

export const Route = createFileRoute('/_app/extensions/$extensionId')({
  component: ExtensionDetailPage,
})
