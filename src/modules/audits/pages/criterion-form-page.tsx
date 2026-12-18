import { Link, useParams } from '@tanstack/react-router'
import { Loader2, TriangleAlert } from 'lucide-react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useCan } from '@/core/permissions/permission-hooks'
import { Banner } from '@/modules/common/components/banner'
import {
  Field,
  FormGrid,
  SimpleSelect,
} from '@/modules/common/components/field'
import { Card, Meter } from '@/modules/common/components/panel'
import { PillButton } from '@/modules/common/components/pills'
import { SaveBar } from '@/modules/common/components/save-bar'
import { SECTORS } from '@/modules/projects/model/types'
import { PageHeader } from '@/shared/components/layout/page-header'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import { useCriteria } from '../api/queries'
import { AuditLocked } from '../components/audit-locked'
import {
  type CriterionForm,
  useCriterionForm,
} from '../hooks/use-criterion-form'
import { WEIGHT_MAX, WEIGHT_MIN } from '../model/audit.rules'
import {
  AUDIT_CATEGORIES,
  type AuditCategory,
  type CriteriaLibrary,
  type Criterion,
} from '../model/types'

/** `/audits/criteria/new` (design `Aud_CriteriaForm`). */
export function CriterionCreatePage() {
  return <Gate />
}

/** `/audits/criteria/$criterionId` */
export function CriterionEditPage() {
  const { criterionId } = useParams({
    from: '/_app/audits/criteria/$criterionId',
  })
  return <Gate id={criterionId} />
}

function Gate({ id }: { id?: string }) {
  const canEdit = useCan('audits.criteria')
  const lib = useCriteria().data
  if (!canEdit) return <AuditLocked criteria />
  if (!lib) return <LoadingState />
  return (
    <CriterionFormView
      lib={lib}
      editing={id ? lib.items.find((c) => c.id === id) : undefined}
    />
  )
}

function CriterionFormView({
  lib,
  editing,
}: {
  lib: CriteriaLibrary
  editing?: Criterion
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.audits' })
  const form = useCriterionForm(lib, editing)
  const [tried, setTried] = useState(false)
  const id = useId()
  const { f, set } = form
  const bad = (key: string) => tried && form.problems.includes(key)
  const missing = form.problems
    .map((p) => k(`criterionForm.problem.${p}`))
    .join(', ')
  const title = editing
    ? k('criterionForm.editTitle', { code: editing.code })
    : k('criterionForm.title')

  return (
    <div className="space-y-5 pb-24">
      <PageHeader title={title} description={k('criterionForm.description')} />
      {tried && missing && (
        <Banner tone="bad" icon={TriangleAlert}>
          {k('form.lacking', { list: missing })}
        </Banner>
      )}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="space-y-4 rounded-lg border bg-card p-5">
          <FormGrid>
            <Field
              label={`${k('criterionForm.name')} *`}
              htmlFor={`${id}-name`}
              full
            >
              <Input
                id={`${id}-name`}
                value={f.name}
                maxLength={200}
                aria-invalid={bad('name')}
                onChange={(e) => set('name', e.target.value)}
              />
            </Field>
            <Field
              label={`${k('criterionForm.category')} *`}
              htmlFor={`${id}-cat`}
            >
              <SimpleSelect
                id={`${id}-cat`}
                value={f.category}
                onChange={(v) => set('category', v as AuditCategory)}
                placeholder={k('criterionForm.pickCategory')}
                options={AUDIT_CATEGORIES.map((c) => ({
                  value: c,
                  label: k(`category.${c}`),
                }))}
              />
            </Field>
            <Field
              label={`${k('criterionForm.weight', { min: WEIGHT_MIN, max: WEIGHT_MAX })} *`}
              htmlFor={`${id}-w`}
            >
              <Input
                id={`${id}-w`}
                inputMode="numeric"
                value={f.weight}
                aria-invalid={bad('weight') || form.weightBad}
                onChange={(e) =>
                  set('weight', e.target.value.replace(/\D/g, '').slice(0, 2))
                }
              />
              {form.weightBad && (
                <small className="text-destructive">
                  {k('criterionForm.weightRange', {
                    min: WEIGHT_MIN,
                    max: WEIGHT_MAX,
                  })}
                </small>
              )}
            </Field>
            <Field
              label={`${k('criterionForm.passIf')} *`}
              htmlFor={`${id}-pass`}
              full
            >
              <Textarea
                id={`${id}-pass`}
                value={f.pass_if}
                maxLength={500}
                aria-invalid={bad('passIf')}
                onChange={(e) => set('pass_if', e.target.value)}
              />
            </Field>
            <Field
              label={k('criterionForm.partialIf')}
              htmlFor={`${id}-part`}
              full
            >
              <Textarea
                id={`${id}-part`}
                value={f.partial_if}
                maxLength={500}
                onChange={(e) => set('partial_if', e.target.value)}
              />
            </Field>
            <Field
              label={k('criterionForm.evidence')}
              htmlFor={`${id}-ev`}
              full
            >
              <Input
                id={`${id}-ev`}
                value={f.evidence_hint}
                maxLength={200}
                placeholder={k('criterionForm.evidencePlaceholder')}
                onChange={(e) => set('evidence_hint', e.target.value)}
              />
            </Field>
          </FormGrid>
          <label className="flex items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-sm">
            <span>
              <span className="block font-semibold">
                {k('criterionForm.mandatory')}
              </span>
              <span className="text-muted-foreground">
                {k('criterionForm.mandatoryHint')}
              </span>
            </span>
            <input
              type="checkbox"
              className="size-4"
              checked={f.is_mandatory}
              onChange={(e) => set('is_mandatory', e.target.checked)}
            />
          </label>
          <fieldset className="m-0 space-y-2 border-0 p-0">
            <legend className="mb-2 p-0 font-bold text-sm">
              {k('criterionForm.sectors')}
            </legend>
            <div className="flex flex-wrap gap-1.5">
              {SECTORS.map((s) => (
                <PillButton
                  key={s}
                  pressed={form.sectorOn(s)}
                  onClick={() => form.toggleSector(s)}
                >
                  {t(`modules.projects.sector.${s}`)}
                </PillButton>
              ))}
            </div>
          </fieldset>
        </section>
        <WeightCard form={form} />
      </div>
      <SaveBar status={k('criterionForm.requiredNote')} ready={!missing}>
        <Button asChild variant="ghost">
          <Link to="/audits/criteria">{k('form.cancel')}</Link>
        </Button>
        <Button
          disabled={form.busy}
          onClick={() => {
            setTried(true)
            if (!missing) void form.save()
          }}
        >
          {form.busy && <Loader2 className="mr-2 size-4 animate-spin" />}
          {k('criterionForm.save')}
        </Button>
      </SaveBar>
    </div>
  )
}

/** ນ້ຳໜັກລວມຫຼັງບັນທຶກ */
function WeightCard({ form }: { form: CriterionForm }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.criterionForm',
  })
  const a = form.after
  const tone =
    a === 100
      ? 'bg-(--tone-ok)'
      : a > 100
        ? 'bg-(--tone-bad)'
        : 'bg-(--tone-warn)'
  return (
    <aside>
      <Card title={k('after')}>
        <div className="flex items-baseline gap-1">
          <b className="text-3xl tabular-nums">{a}</b>
          <span className="text-muted-foreground">/ 100</span>
        </div>
        <div className="my-2 flex">
          <Meter pct={Math.min(100, a)} className={tone} />
        </div>
        <p className="m-0 text-muted-foreground text-sm">
          {a === 100
            ? k('afterExact')
            : a > 100
              ? k('afterOver', { n: a - 100 })
              : k('afterShort', { n: 100 - a })}
        </p>
      </Card>
    </aside>
  )
}
