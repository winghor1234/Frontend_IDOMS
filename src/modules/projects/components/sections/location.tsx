import { ArrowLeftRight, MapPin, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Banner } from '@/modules/common/components/banner'
import { Field } from '@/modules/common/components/field'
import {
  PlacePicker,
  type PlaceValue,
} from '@/modules/geo/components/place-picker'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { useUpdateProject } from '../../api/queries'
import { looksSwapped } from '../../model/biz.rules'
import { LocationPicker } from '../location-picker'
import {
  nul,
  num,
  SectionForm,
  type SectionProps,
  useSectionSave,
} from './shared'

/** 2. ທີ່ຕັ້ງ ແລະພິກັດ GPS — place chain, address and the pin (GPS, map or typed). */
export function LocationSection({ project, formId, onSaved }: SectionProps) {
  const { t: f } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.form',
  })
  const [place, setPlace] = useState<PlaceValue>({
    province_id: project.province_id,
    district_id: project.district_id,
    village_id: project.village_id,
    province: project.province,
    district: project.district,
    village: project.village,
  })
  const [v, setV] = useState({
    address: project.address ?? '',
    lat: project.latitude ?? '',
    lng: project.longitude ?? '',
  })
  const update = useUpdateProject(project.id)
  const { error, fail, run } = useSectionSave(onSaved)
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setV({ ...v, [k]: e.target.value })
  const setPin = (lat: string, lng: string) => setV((s) => ({ ...s, lat, lng }))

  function pinCurrentPosition() {
    if (!navigator.geolocation) return fail(f('geoError'))
    navigator.geolocation.getCurrentPosition(
      (p) =>
        setPin(p.coords.latitude.toFixed(6), p.coords.longitude.toFixed(6)),
      () => fail(f('geoError'))
    )
  }

  function save() {
    if (!place.province_id || !place.district_id)
      return fail(f('provinceRequired'))
    if (looksSwapped(v.lat, v.lng)) return fail(f('swapped'))
    return run(() =>
      update.mutateAsync({
        province_id: place.province_id,
        district_id: place.district_id,
        village_id: place.village_id,
        village: place.village_id ? null : nul(place.village ?? ''),
        address: nul(v.address),
        latitude: num(v.lat),
        longitude: num(v.lng),
      })
    )
  }

  return (
    <SectionForm id={formId} onSubmit={save} error={error}>
      <PlacePicker value={place} onChange={setPlace} />
      <Field label={f('address')} full htmlFor="l-addr">
        <Input id="l-addr" value={v.address} onChange={set('address')} />
      </Field>
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <Button type="button" variant="outline" onClick={pinCurrentPosition}>
          <MapPin className="mr-2 size-4" />
          {f('useLocation')}
        </Button>
        <LocationPicker lat={v.lat} lng={v.lng} onChange={setPin} />
        {(v.lat || v.lng) && (
          <Button type="button" variant="ghost" onClick={() => setPin('', '')}>
            <X className="mr-2 size-4" />
            {f('clearPin')}
          </Button>
        )}
      </div>
      <Field label={f('lat')} htmlFor="l-lat">
        <Input
          id="l-lat"
          inputMode="decimal"
          value={v.lat}
          onChange={set('lat')}
        />
      </Field>
      <Field label={f('lng')} htmlFor="l-lng">
        <Input
          id="l-lng"
          inputMode="decimal"
          value={v.lng}
          onChange={set('lng')}
        />
      </Field>
      {looksSwapped(v.lat, v.lng) && (
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <Banner tone="warn" icon={ArrowLeftRight}>
            {f('swapped')}
          </Banner>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setPin(v.lng, v.lat)}
          >
            {f('swap')}
          </Button>
        </div>
      )}
    </SectionForm>
  )
}
