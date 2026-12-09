import { createFileRoute } from '@tanstack/react-router'

import { parseGeoListSearch } from '../model/types'
import { GeoPage } from '../pages/geo-page'

export const Route = createFileRoute('/_app/geo/')({
  validateSearch: parseGeoListSearch,
  component: GeoPage,
})
