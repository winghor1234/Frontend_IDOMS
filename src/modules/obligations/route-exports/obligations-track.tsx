import { createFileRoute } from '@tanstack/react-router'

import { TrackPage } from '../pages/track-page'

export const Route = createFileRoute('/_app/obligations/track')({
  component: TrackPage,
})
