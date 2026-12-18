import { Link } from '@tanstack/react-router'
import L from 'leaflet'
import { MapPinOff } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { kip } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { type MapPoint, mapPoints } from '../model/biz.rules'
import type { ProjectListItem } from '../model/types'
import { LAOS_CENTER, osmMap } from './osm-map'
import { ComplianceChip } from './project-status-chip'

const OWED = '#b45309'
const CLEAR = '#0b6e5f'

/** The list as pins (design `Biz` map view); a click shows the business in the side card. */
export function BizMap({ rows }: { rows: ProjectListItem[] }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.map',
  })
  const points = useMemo(() => mapPoints(rows), [rows])
  const [picked, setPicked] = useState<MapPoint | null>(points[0] ?? null)

  if (!points.length)
    return (
      <div className="flex flex-col items-center gap-2 px-4 py-12 text-center text-muted-foreground text-sm">
        <MapPinOff aria-hidden className="size-5" />
        {k('noPins')}
      </div>
    )

  return (
    <div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="space-y-2">
        <PinMap points={points} onPick={setPicked} />
        <p className="m-0 flex flex-wrap gap-4 text-muted-foreground text-xs">
          <Legend color={OWED} label={k('owed')} />
          <Legend color={CLEAR} label={k('clear')} />
          <span>{k('shown', { n: points.length, total: rows.length })}</span>
        </p>
      </div>
      {picked && <PickedCard point={picked} />}
    </div>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        aria-hidden
        className="size-2.5 rounded-full"
        style={{ background: color }}
      />
      {label}
    </span>
  )
}

function PinMap({
  points,
  onPick,
}: {
  points: MapPoint[]
  onPick: (p: MapPoint) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!box.current) return
    const map = osmMap(box.current, LAOS_CENTER, 6)
    for (const p of points) {
      const color = Number(p.item.owed) > 0 ? OWED : CLEAR
      L.circleMarker([p.lat, p.lng], { radius: 8, color, fillOpacity: 0.8 })
        .bindTooltip(p.item.company.name)
        .on('click', () => onPick(p))
        .addTo(map)
    }
    if (points.length > 1)
      map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), {
        padding: [24, 24],
        maxZoom: 12,
      })
    else map.setView([points[0].lat, points[0].lng], 11)
    return () => {
      map.remove()
    }
  }, [points, onPick])
  return <div ref={box} className="z-0 h-[460px] w-full rounded-md border" />
}

function PickedCard({ point: { item: p, lat, lng } }: { point: MapPoint }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.map',
  })
  const rows: Array<[string, React.ReactNode]> = [
    [k('place'), [p.district, p.province].filter(Boolean).join(', ') || '—'],
    [k('gps'), `${lat.toFixed(5)}, ${lng.toFixed(5)}`],
    [k('compliance'), <ComplianceChip key="c" compliance={p.compliance} />],
    [k('owedLabel'), kip(p.owed)],
  ]
  return (
    <aside className="space-y-3 rounded-lg border p-4">
      <b className="block">{p.company.name}</b>
      <dl className="m-0 space-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground text-xs">{label}</dt>
            <dd className="m-0">{value}</dd>
          </div>
        ))}
      </dl>
      <Button asChild size="sm" className="w-full">
        <Link to="/projects/$projectId" params={{ projectId: p.id }}>
          {k('open')}
        </Link>
      </Button>
    </aside>
  )
}

/** One read-only pin (the detail page's location tab). */
export function PinPreview({ lat, lng }: { lat: number; lng: number }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!box.current) return
    const map = osmMap(box.current, [lat, lng], 13)
    L.circleMarker([lat, lng], {
      radius: 9,
      color: CLEAR,
      fillOpacity: 0.8,
    }).addTo(map)
    return () => {
      map.remove()
    }
  }, [lat, lng])
  return <div ref={box} className="z-0 h-72 w-full rounded-md border" />
}
