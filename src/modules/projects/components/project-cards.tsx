import { Link } from '@tanstack/react-router'
import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Chip } from '@/modules/common/components/status-chip'
import { dmy } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import type { ProjectDetail } from '../model/types'

/** Shown right after "ບັນທຶກ" activates the project (prototype `regDone`). */
export function SubmittedCard({
  name,
  onView,
}: {
  name: string
  onView: () => void
}) {
  const { t } = useTranslation()
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-primary/10 text-primary">
          <Check className="h-7 w-7" />
        </span>
        <h2 className="m-0 mt-2 font-bold text-base">
          {t('modules.projects.hub.submitted')}
        </h2>
        <p className="m-0 text-muted-foreground text-sm">{name}</p>
        <p className="m-0 text-muted-foreground text-sm">
          {t('modules.projects.hub.submittedHint')}
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Button onClick={onView}>
            {t('modules.projects.hub.viewProfile')}
          </Button>
          <Button asChild variant="outline">
            <Link to="/projects/register">
              {t('modules.projects.hub.registerAnother')}
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

/** Right column: the facts of the registration at a glance. */
export function DetailsCard({ p }: { p: ProjectDetail }) {
  const { t } = useTranslation()
  const lic = p.licenses.find((l) => l.type === 'BUSINESS_LICENSE')
  const contact = p.company.primary_contact
  const rows: Array<[string, React.ReactNode]> = [
    [
      t('modules.projects.detail.company'),
      `${p.company.name}${p.company.name_en ? ` (${p.company.name_en})` : ''}`,
    ],
    [t('modules.common.tin'), p.company.tin],
    [
      t('modules.projects.detail.capacity'),
      p.capacity_value
        ? `${Number(p.capacity_value).toLocaleString('en-US')} ${p.capacity_unit ? t(`modules.projects.unit.${p.capacity_unit}`) : ''}`
        : '—',
    ],
    [
      t('modules.projects.detail.location'),
      [p.village, p.district, p.province].filter(Boolean).join(', ') || '—',
    ],
    [
      t('modules.projects.sections.contact.title'),
      contact ? `${contact.full_name} · ${contact.phone ?? ''}` : '—',
    ],
    [
      t('modules.projects.detail.license'),
      lic ? (
        <>
          {lic.number}{' '}
          <Chip tone="muted">
            {dmy(lic.issued_date)} – {dmy(lic.expiry_date)}
          </Chip>
        </>
      ) : (
        '—'
      ),
    ],
  ]
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {t('modules.projects.detail.details')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="m-0 text-right">{v}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}
