import { MapPin } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '@/modules/common/api/errors'
import {
  Field,
  FormGrid,
  SimpleSelect,
} from '@/modules/common/components/field'
import { PROVINCES } from '@/modules/common/model/constants'
import { districtsOf, villagesOf } from '@/modules/common/model/locations'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { useUpdateProject } from '../../api/queries'
import { LocationPicker } from '../location-picker'
import { Actions, nul, num, type SectionProps } from './shared'

/** Options from a list, keeping a saved value that the list no longer has (older records). */
const withCurrent = (items: string[], current: string) =>
  (current && !items.includes(current) ? [current, ...items] : items).map(
    (v) => ({
      value: v,
      label: v,
    })
  )

export function LocationSection({ project, onDone }: SectionProps) {
  const { t } = useTranslation()
  const [f, setF] = useState({
    province: project.province ?? '',
    district: project.district ?? '',
    village: project.village ?? '',
    address: project.address ?? '',
    lat: project.latitude ?? '',
    lng: project.longitude ?? '',
  })
  const [error, setError] = useState<string>()
  const update = useUpdateProject(project.id)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [k]: e.target.value })

  function fillFromGps() {
    if (!navigator.geolocation)
      return setError(t('modules.projects.form.geoError'))
    navigator.geolocation.getCurrentPosition(
      (p) =>
        setF((s) => ({
          ...s,
          lat: p.coords.latitude.toFixed(6),
          lng: p.coords.longitude.toFixed(6),
        })),
      () => setError(t('modules.projects.form.geoError'))
    )
  }

  async function save() {
    if (!f.province || !f.district.trim())
      return setError(t('modules.projects.form.provinceRequired'))
    setError(undefined)
    try {
      await update.mutateAsync({
        province: f.province,
        district: nul(f.district),
        village: nul(f.village),
        address: nul(f.address),
        latitude: num(f.lat),
        longitude: num(f.lng),
      })
      toast.success(t('modules.common.saved'))
      onDone()
    } catch (e) {
      setError(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <>
      <FormGrid>
        <Field label={t('modules.projects.form.province')} htmlFor="l-prov">
          <SimpleSelect
            id="l-prov"
            value={f.province}
            onChange={(v) =>
              setF({ ...f, province: v, district: '', village: '' })
            }
            options={withCurrent([...PROVINCES], f.province)}
          />
        </Field>
        <Field label={t('modules.projects.form.district')} htmlFor="l-dist">
          <SimpleSelect
            id="l-dist"
            value={f.district}
            onChange={(v) => setF({ ...f, district: v, village: '' })}
            options={withCurrent(districtsOf(f.province), f.district)}
          />
        </Field>
        <Field label={t('modules.projects.form.village')} htmlFor="l-vil">
          <Input
            id="l-vil"
            list="l-vil-options"
            autoComplete="off"
            disabled={!f.district}
            value={f.village}
            onChange={set('village')}
          />
          <datalist id="l-vil-options">
            {villagesOf(f.province, f.district).map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
        </Field>
        <Field label={t('modules.projects.form.address')} htmlFor="l-addr">
          <Input id="l-addr" value={f.address} onChange={set('address')} />
        </Field>
        <Field label={t('modules.projects.form.lat')} htmlFor="l-lat">
          <Input
            id="l-lat"
            inputMode="decimal"
            value={f.lat}
            onChange={set('lat')}
          />
        </Field>
        <Field label={t('modules.projects.form.lng')} htmlFor="l-lng">
          <Input
            id="l-lng"
            inputMode="decimal"
            value={f.lng}
            onChange={set('lng')}
          />
        </Field>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <LocationPicker
            lat={f.lat}
            lng={f.lng}
            onChange={(lat, lng) => setF((s) => ({ ...s, lat, lng }))}
          />
          <Button type="button" variant="outline" onClick={fillFromGps}>
            <MapPin className="mr-2 h-4 w-4" />
            {t('modules.projects.form.useLocation')}
          </Button>
          {f.lat && f.lng && (
            <Button asChild variant="outline">
              <a
                target="_blank"
                rel="noopener noreferrer"
                href={`https://www.google.com/maps?q=${f.lat},${f.lng}`}
              >
                {t('modules.projects.form.viewMap')}
              </a>
            </Button>
          )}
        </div>
      </FormGrid>
      <Actions busy={update.isPending} onSave={save} error={error} />
    </>
  )
}
