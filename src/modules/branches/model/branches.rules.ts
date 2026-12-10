import type { PlaceValue } from '@/modules/geo/components/place-picker'
import type { Branch, BranchPayload, BranchType } from './types'

export interface BranchDraft {
  name: string
  code: string
  type: BranchType
  area: string
  phone: string
  email: string
  place: PlaceValue
  address: string
  lat: string
  lng: string
  is_active: boolean
  accepts_intake: boolean
  is_main: boolean
}

const NO_PLACE: PlaceValue = {
  province_id: null,
  district_id: null,
  village_id: null,
  province: null,
  district: null,
  village: null,
}

export const EMPTY_DRAFT: BranchDraft = {
  name: '',
  code: '',
  type: 'PROVINCIAL',
  area: '',
  phone: '',
  email: '',
  place: NO_PLACE,
  address: '',
  lat: '',
  lng: '',
  is_active: true,
  accepts_intake: true,
  is_main: false,
}

export function draftOf(b: Branch): BranchDraft {
  return {
    name: b.name,
    code: b.code,
    type: b.type,
    area: b.area ?? '',
    phone: b.phone ?? '',
    email: b.email ?? '',
    place: {
      province_id: b.province_id,
      district_id: b.district_id,
      village_id: b.village_id,
      province: b.province,
      district: b.district,
      village: b.village,
    },
    address: b.address ?? '',
    lat: b.latitude ?? '',
    lng: b.longitude ?? '',
    is_active: b.is_active,
    accepts_intake: b.accepts_intake,
    is_main: b.is_main,
  }
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

/** Letters, digits and "-", upper-case — as the server stores it. */
export const normalizeCode = (v: string) =>
  v.toUpperCase().replace(/[^A-Z0-9-]/g, '')

const coord = (v: string, limit: number) => {
  if (!v.trim()) return null
  const n = Number(v)
  return Number.isFinite(n) && Math.abs(n) <= limit ? n : Number.NaN
}

/** Both coordinates or neither, each a number in range. */
export function coordsOk(d: Pick<BranchDraft, 'lat' | 'lng'>): boolean {
  const lat = coord(d.lat, 90)
  const lng = coord(d.lng, 180)
  if (lat === null && lng === null) return true
  return lat !== null && lng !== null && !Number.isNaN(lat + lng)
}

export type BranchProblem =
  | 'name'
  | 'code'
  | 'province'
  | 'district'
  | 'village'
  | 'dupCode'
  | 'email'
  | 'coords'

/** What still blocks saving, in the order the form shows it. */
export function branchProblems(
  d: BranchDraft,
  dupCode: boolean
): BranchProblem[] {
  const out: BranchProblem[] = []
  if (!d.name.trim()) out.push('name')
  if (!d.code.trim()) out.push('code')
  if (!d.place.province_id) out.push('province')
  if (!d.place.district_id) out.push('district')
  if (!d.place.village_id && !d.place.village?.trim()) out.push('village')
  if (dupCode && d.code.trim()) out.push('dupCode')
  if (d.email.trim() && !EMAIL.test(d.email.trim())) out.push('email')
  if (!coordsOk(d)) out.push('coords')
  return out
}

/** The form's sections: their fields (to count changes) and their required problems. */
export const SECTIONS = {
  basic: {
    fields: ['name', 'code', 'type', 'area'],
    required: ['name', 'code'],
  },
  contact: {
    fields: ['phone', 'email', 'place', 'address', 'lat', 'lng'],
    required: ['province', 'district', 'village'],
  },
  status: {
    fields: ['is_active', 'accepts_intake', 'is_main'],
    required: [],
  },
} as const satisfies Record<
  string,
  { fields: readonly (keyof BranchDraft)[]; required: readonly BranchProblem[] }
>
export type SectionKey = keyof typeof SECTIONS

const same = (a: unknown, b: unknown) =>
  typeof a === 'string' && typeof b === 'string'
    ? a.trim() === b.trim()
    : JSON.stringify(a) === JSON.stringify(b)

export const changedIn = (
  base: BranchDraft,
  d: BranchDraft,
  fields: readonly (keyof BranchDraft)[]
) => fields.filter((k) => !same(base[k], d[k])).length

const orNull = (v: string) => v.trim() || null

/**
 * POST / PATCH body. The status switches go only on an edit; `is_main` only when it is
 * switched on (the server never takes it off — another branch takes over).
 */
export function branchPayload(
  d: BranchDraft,
  base?: BranchDraft
): BranchPayload {
  const body: BranchPayload = {
    name: d.name.trim(),
    code: normalizeCode(d.code),
    type: d.type,
    area: orNull(d.area),
    phone: orNull(d.phone),
    email: orNull(d.email),
    address: orNull(d.address),
    province_id: d.place.province_id,
    district_id: d.place.district_id,
    village_id: d.place.village_id,
    village: d.place.village_id ? null : orNull(d.place.village ?? ''),
    latitude: coord(d.lat, 90),
    longitude: coord(d.lng, 180),
  }
  if (!base) return body
  return {
    ...body,
    is_active: d.is_active,
    accepts_intake: d.accepts_intake,
    ...(d.is_main && !base.is_main ? { is_main: true as const } : {}),
  }
}

/** Name order, as the list's sort toggle. */
export const sortByName = (items: Branch[], desc: boolean) =>
  [...items].sort(
    (a, b) => a.name.localeCompare(b.name, 'lo') * (desc ? -1 : 1)
  )

/** "ບ້ານ · ເມືອງ · ແຂວງ", smallest first; empty parts dropped. */
export const placeLine = (p: {
  village: string | null
  district: string | null
  province: string | null
}) => [p.village, p.district, p.province].filter(Boolean).join(' · ')

/** First letter for the preview avatar, without the "ສາຂາ" / "ໜ່ວຍບໍລິການ" prefix. */
export const initialOf = (name: string) =>
  name
    .replace(/^(ສາຂາ|ໜ່ວຍບໍລິການ)\s?/, '')
    .trim()
    .slice(0, 1) || 'ສ'

/** OpenStreetMap link for the saved pin. */
export const mapLink = (lat: string, lng: string) =>
  `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`
