import { createFileRoute } from '@tanstack/react-router'

import { GeoDetailPage } from '../pages/geo-detail-page'

export const Route = createFileRoute('/_app/geo/$areaId/')({
  component: GeoDetailPage,
})
