import { Link } from '@tanstack/react-router'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { errorText } from '@/modules/common/api/errors'
import { Field, FormGrid } from '@/modules/common/components/field'
import { Stepper } from '@/modules/common/components/stepper'
import { companiesApi } from '@/modules/companies/api/client'
import type { DuplicateHit } from '@/modules/companies/model/types'
import { PageHeader } from '@/shared/components/layout/page-header'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import { DuplicateHits } from '../components/duplicate-hits'
import { NewProjectForm } from '../components/new-project-form'
import { REGISTER_STEPS } from '../model/types'

type Stage =
  | { kind: 'search' }
  | { kind: 'hits'; hits: DuplicateHit[] }
  | { kind: 'create'; link: DuplicateHit | null }

const STEP: Record<Stage['kind'], number> = { search: 0, hits: 1, create: 2 }

/**
 * ຂັ້ນຕອນທີ 1: search → duplicates? → found: edit the existing project (no new record) ·
 * not found: create a new company + project → the profile hub (`/projects/$id`).
 */
export function ProjectRegisterPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.register',
  })
  const [stage, setStage] = useState<Stage>({ kind: 'search' })
  const [name, setName] = useState('')
  const [tin, setTin] = useState('')
  const [error, setError] = useState<string>()
  const [checking, setChecking] = useState(false)

  async function check(n = name, tn = tin) {
    if (!n.trim() && !tn.trim()) return setError(k('needOne'))
    setError(undefined)
    setChecking(true)
    try {
      const { items } = await companiesApi.duplicates({
        name: n.trim() || undefined,
        tin: tn.trim() || undefined,
      })
      setStage(
        items.length
          ? { kind: 'hits', hits: items }
          : { kind: 'create', link: null }
      )
    } catch (e) {
      setError(errorText(e, t('modules.common.loadError')))
    } finally {
      setChecking(false)
    }
  }

  const steps = REGISTER_STEPS.map((s) => t(`modules.projects.steps.${s}`))
  const onEnter = (e: React.KeyboardEvent) => e.key === 'Enter' && check()

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/projects">
          <ArrowLeft className="mr-2 h-4 w-4" /> {t('modules.common.back')}
        </Link>
      </Button>
      <PageHeader title={k('title')} description={k('description')} />
      <Stepper steps={steps} current={STEP[stage.kind]} />

      {stage.kind === 'search' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{k('searchTitle')}</CardTitle>
            <p className="m-0 text-muted-foreground text-sm">
              {k('searchHint')}
            </p>
          </CardHeader>
          <CardContent>
            <FormGrid>
              <Field label={k('name')} htmlFor="r-name">
                <Input
                  id="r-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={onEnter}
                />
              </Field>
              <Field label={k('tin')} htmlFor="r-tin">
                <Input
                  id="r-tin"
                  value={tin}
                  onChange={(e) => setTin(e.target.value)}
                  onKeyDown={onEnter}
                />
              </Field>
            </FormGrid>
            {error && <p className="mt-3 mb-0 text-red-600 text-sm">{error}</p>}
            <div className="mt-5 flex flex-wrap gap-2">
              <Button onClick={() => check()} disabled={checking}>
                {checking && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {k('check')}
              </Button>
              <Button asChild variant="outline">
                <Link to="/projects">{t('modules.common.cancel')}</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {stage.kind === 'hits' && (
        <DuplicateHits
          hits={stage.hits}
          onAddProject={(hit) => setStage({ kind: 'create', link: hit })}
          onNotSame={() => setStage({ kind: 'create', link: null })}
          onBack={() => setStage({ kind: 'search' })}
        />
      )}

      {stage.kind === 'create' && (
        <NewProjectForm
          link={stage.link}
          initialName={name}
          initialTin={tin}
          onTinTaken={(n, tn) => {
            setName(n)
            setTin(tn)
            void check(n, tn)
          }}
        />
      )}
    </div>
  )
}
