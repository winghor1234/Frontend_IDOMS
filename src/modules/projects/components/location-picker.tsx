import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { Map as MapIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'

type Point = { lat: number; lng: number }

const LAOS_CENTER: Point = { lat: 18.2, lng: 103.9 }

/** Click the map to drop a pin; the chosen point is returned with 6 decimals. */
function PickMap({
  start,
  onPick,
}: {
  start: Point | null
  onPick: (p: Point) => void
}) {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!box.current) return
    const map = L.map(box.current).setView(start ?? LAOS_CENTER, start ? 14 : 6)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map)
    const pin = L.circleMarker(start ?? LAOS_CENTER, {
      radius: 9,
      color: '#dc2626',
      fillOpacity: 0.8,
    })
    if (start) pin.addTo(map)
    map.on('click', (e: L.LeafletMouseEvent) => {
      pin.setLatLng(e.latlng).addTo(map)
      onPick({ lat: e.latlng.lat, lng: e.latlng.lng })
    })
    // The dialog animates open; re-measure once it has its final size.
    const timer = setTimeout(() => map.invalidateSize(), 250)
    return () => {
      clearTimeout(timer)
      map.remove()
    }
  }, [start, onPick])

  return <div ref={box} className="h-[60vh] w-full rounded-md border" />
}

export function LocationPicker({
  lat,
  lng,
  onChange,
}: {
  lat: string | number
  lng: string | number
  onChange: (lat: string, lng: string) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.form',
  })
  const [open, setOpen] = useState(false)
  const [start, setStart] = useState<Point | null>(null)
  const picked = useRef<Point | null>(null)
  const [hasPick, setHasPick] = useState(false)

  function openPicker() {
    const p = { lat: Number(lat), lng: Number(lng) }
    setStart(
      lat !== '' &&
        lng !== '' &&
        Number.isFinite(p.lat) &&
        Number.isFinite(p.lng)
        ? p
        : null
    )
    picked.current = null
    setHasPick(false)
    setOpen(true)
  }

  // Stable so the map is not rebuilt on every render.
  const onPick = useRef((p: Point) => {
    picked.current = p
    setHasPick(true)
  }).current

  function confirm() {
    const p = picked.current
    if (p) onChange(p.lat.toFixed(6), p.lng.toFixed(6))
    setOpen(false)
  }

  return (
    <>
      <Button type="button" variant="outline" onClick={openPicker}>
        <MapIcon className="mr-2 h-4 w-4" />
        {k('pickOnMap')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{k('pickOnMap')}</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground text-sm">{k('pickHint')}</p>
          {open && <PickMap start={start} onPick={onPick} />}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              {k('pickCancel')}
            </Button>
            <Button type="button" disabled={!hasPick} onClick={confirm}>
              {k('pickConfirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
