import { useTranslation } from 'react-i18next'
import { Field, SimpleSelect } from '@/modules/common/components/field'
import { Input } from '@/shared/components/ui/input'
import { useGeoOptions } from '../api/queries'
import type { GeoOption } from '../model/types'

/** A project / company place: picked area ids plus their saved names (labels). */
export interface PlaceValue {
  province_id: string | null
  district_id: string | null
  village_id: string | null
  province: string | null
  district: string | null
  village: string | null
}

/** Village select value meaning "not in the list, type it". */
const OTHER = '__other'

/**
 * Options of one level. A saved area that is no longer offered (deactivated) stays visible
 * under its saved name, so an old record still shows and saves its place.
 */
function optionsOf(
  items: GeoOption[] | undefined,
  savedId: string | null,
  savedName: string | null,
  inactive: string
) {
  const list = (items ?? []).map((o) => ({ value: o.id, label: o.name_lo }))
  if (savedId && !list.some((o) => o.value === savedId)) {
    list.unshift({
      value: savedId,
      label: `${savedName ?? ''} ${inactive}`.trim(),
    })
  }
  return list
}

/** Cascading ແຂວງ → ເມືອງ → ບ້ານ pickers fed by `/geo/options`. */
export function PlacePicker({
  value,
  onChange,
}: {
  value: PlaceValue
  onChange: (v: PlaceValue) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.geo.picker',
  })
  const provinces = useGeoOptions('PROVINCE')
  const districts = useGeoOptions('DISTRICT', value.province_id ?? undefined)
  const villages = useGeoOptions('VILLAGE', value.district_id ?? undefined)
  const nameOf = (items: GeoOption[] | undefined, id: string) =>
    items?.find((o) => o.id === id)?.name_lo ?? null
  const typedVillage =
    Boolean(value.district_id) && !value.village_id && value.village !== null

  return (
    <>
      <Field label={k('province')} htmlFor="place-province">
        <SimpleSelect
          id="place-province"
          value={value.province_id ?? ''}
          placeholder={k('pick')}
          options={optionsOf(
            provinces.data,
            value.province_id,
            value.province,
            k('inactive')
          )}
          onChange={(id) =>
            onChange({
              province_id: id,
              province: nameOf(provinces.data, id) ?? value.province,
              district_id: null,
              district: null,
              village_id: null,
              village: null,
            })
          }
        />
      </Field>
      <Field label={k('district')} htmlFor="place-district">
        <SimpleSelect
          id="place-district"
          value={value.district_id ?? ''}
          placeholder={k('pick')}
          options={optionsOf(
            districts.data,
            value.district_id,
            value.district,
            k('inactive')
          )}
          onChange={(id) =>
            onChange({
              ...value,
              district_id: id,
              district: nameOf(districts.data, id) ?? value.district,
              village_id: null,
              village: null,
            })
          }
        />
      </Field>
      <Field label={k('village')} htmlFor="place-village">
        <SimpleSelect
          id="place-village"
          value={typedVillage ? OTHER : (value.village_id ?? '')}
          placeholder={k('pick')}
          options={[
            ...optionsOf(
              villages.data,
              value.village_id,
              value.village,
              k('inactive')
            ),
            { value: OTHER, label: k('villageOther') },
          ]}
          onChange={(id) =>
            onChange(
              id === OTHER
                ? { ...value, village_id: null, village: '' }
                : {
                    ...value,
                    village_id: id,
                    village: nameOf(villages.data, id) ?? value.village,
                  }
            )
          }
        />
        {typedVillage && (
          <Input
            aria-label={k('villageName')}
            placeholder={k('villageName')}
            value={value.village ?? ''}
            onChange={(e) => onChange({ ...value, village: e.target.value })}
          />
        )}
      </Field>
    </>
  )
}
