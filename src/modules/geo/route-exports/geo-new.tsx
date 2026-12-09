import { createFileRoute } from '@tanstack/react-router'

import { parseGeoNewSearch } from '../model/types'
import { GeoCreatePage } from '../pages/geo-form-page'

export const Route = createFileRoute('/_app/geo/new')({
  validateSearch: parseGeoNewSearch,
  component: GeoCreatePage,
})
