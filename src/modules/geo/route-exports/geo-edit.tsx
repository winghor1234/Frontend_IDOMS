import { createFileRoute } from '@tanstack/react-router'

import { GeoEditPage } from '../pages/geo-form-page'

export const Route = createFileRoute('/_app/geo/$areaId/edit')({
  component: GeoEditPage,
})
