import 'leaflet/dist/leaflet.css'
import L from 'leaflet'

export const LAOS_CENTER: L.LatLngTuple = [18.2, 103.9]

/** A Leaflet map on OpenStreetMap tiles (every map of this module starts here). */
export function osmMap(
  el: HTMLElement,
  center: L.LatLngExpression,
  zoom: number
): L.Map {
  const map = L.map(el).setView(center, zoom)
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap',
  }).addTo(map)
  return map
}
