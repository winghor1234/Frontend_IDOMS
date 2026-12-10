import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { AlertTriangle, Loader2, Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { Field, FormGrid } from '@/modules/common/components/field'
import { Stepper } from '@/modules/common/components/stepper'
import { companiesApi } from '@/modules/companies/api/client'
import type { DuplicateHit } from '@/modules/companies/model/types'
import { PageHeader } from '@/shared/components/layout/page-header'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { DuplicateHits } from '../components/duplicate-hits'
import { ProfileEditor, type SaveIntent } from '../components/profile-editor'
import { ProjectLoader } from '../components/project-loader'
import { DoneCard, ReviewStep } from '../components/register-review'
import {
  type ProjectDetail,
  REGISTER_STEPS,
  type RegisterSearch,
  type SectionKey,
} from '../model/types'

/**
 * ຂຶ້ນທະບຽນໜ່ວຍທຸລະກິດ (design `Biz` register): search → duplicates → profile → review →
 * sent for approval. Until the draft exists the first steps live in this page; afterwards the
 * URL carries `?project=` (+ `step`, `sec`) so a reload or "continue" lands on the same place.
 */
export function ProjectRegisterPage() {
  const search = useSearch({ from: '/_app/projects/register' })
  if (!search.project) return <FindStep />
  return (
    <ProjectLoader id={search.project}>
      {(p) => <DraftStep p={p} search={search} />}
    </ProjectLoader>
  )
}

/** Header + the 5-step bar, shared by every step. */
function RegisterShell({
  current,
  children,
}: {
  current: number
  children: React.ReactNode
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.register',
  })
  return (
    <div className="space-y-5">
      <PageHeader
        title={k('title')}
        description={k('description')}
        actions={
          <Button asChild variant="ghost">
            <Link to="/projects">{t('modules.common.cancel')}</Link>
          </Button>
        }
      />
      <Stepper
        steps={REGISTER_STEPS.map((s) => t(`modules.projects.steps.${s}`))}
        current={current}
      />
      {children}
    </div>
  )
}

type Stage =
  | { kind: 'search' }
  | { kind: 'hits'; hits: DuplicateHit[] }
  | { kind: 'create'; link: DuplicateHit | null }

const STEP: Record<Stage['kind'], number> = { search: 0, hits: 1, create: 2 }

/** Steps 1–3 before a draft exists: search, duplicates, section 1 of a new profile. */
function FindStep() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.register',
  })
  const navigate = useNavigate()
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
      setStage({ kind: 'hits', hits: items })
    } catch (e) {
      setError(errorText(e, t('modules.common.loadError')))
    } finally {
      setChecking(false)
    }
  }

  const onCreated = (p: ProjectDetail, intent: SaveIntent) =>
    navigate({
      to: '/projects/register',
      search: {
        project: p.id,
        sec: intent === 'draft' ? 'basic' : 'location',
      },
    })

  return (
    <RegisterShell current={STEP[stage.kind]}>
      {stage.kind === 'search' && (
        <section className="max-w-3xl rounded-lg border bg-card p-5">
          <h2 className="m-0 font-bold text-base">{k('searchTitle')}</h2>
          <p className="mt-0 mb-4 text-muted-foreground text-sm">
            {k('searchHint')}
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void check()
            }}
          >
            <FormGrid>
              <Field label={k('name')} htmlFor="r-name">
                <Input
                  id="r-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field label={k('tin')} htmlFor="r-tin">
                <Input
                  id="r-tin"
                  value={tin}
                  onChange={(e) => setTin(e.target.value)}
                />
              </Field>
            </FormGrid>
            {error && (
              <p
                role="alert"
                className="mt-2 mb-0 flex items-center gap-1.5 text-red-600 text-sm"
              >
                <AlertTriangle aria-hidden className="size-4" />
                {error}
              </p>
            )}
            <Button type="submit" className="mt-4" disabled={checking}>
              {checking ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <Search aria-hidden className="mr-2 size-4" />
              )}
              {k('check')}
            </Button>
          </form>
        </section>
      )}

      {stage.kind === 'hits' && (
        <DuplicateHits
          hits={stage.hits}
          onLink={(hit) => setStage({ kind: 'create', link: hit })}
          onCreate={() => setStage({ kind: 'create', link: null })}
          onBack={() => setStage({ kind: 'search' })}
        />
      )}

      {stage.kind === 'create' && (
        <ProfileEditor
          project={null}
          mode="register"
          sec="basic"
          onSec={() => undefined}
          onFinish={() => undefined}
          onCancel={() => navigate({ to: '/projects' })}
          create={{
            link: stage.link,
            initialName: name,
            initialTin: tin,
            onTinTaken: (n, tn) => {
              setName(n)
              setTin(tn)
              void check(n, tn)
            },
            onCreated,
          }}
        />
      )}
    </RegisterShell>
  )
}

/** Steps 3–5 of an existing draft: the profile form, the review, "sent for approval". */
function DraftStep({
  p,
  search,
}: {
  p: ProjectDetail
  search: RegisterSearch
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.register',
  })
  const navigate = useNavigate()
  const go = (patch: Partial<RegisterSearch>) =>
    navigate({
      to: '/projects/register',
      search: { project: p.id, ...patch },
      replace: true,
    })
  const toProfile = (sec: SectionKey) => go({ sec })

  // Once sent, the draft is locked until the approvers decide.
  if (search.step === 'done' || p.status === 'PENDING_REVIEW')
    return (
      <RegisterShell current={4}>
        <DoneCard p={p} />
      </RegisterShell>
    )
  if (search.step === 'review')
    return (
      <RegisterShell current={3}>
        <ReviewStep
          p={p}
          onEdit={toProfile}
          onDone={() => go({ step: 'done' })}
        />
      </RegisterShell>
    )
  return (
    <RegisterShell current={2}>
      {p.status === 'RETURNED' && (
        <Banner tone="warn" icon={AlertTriangle}>
          {k('returned', { reason: p.approval?.comment ?? '—' })}
        </Banner>
      )}
      <ProfileEditor
        project={p}
        mode="register"
        sec={search.sec ?? 'basic'}
        onSec={toProfile}
        onFinish={() => go({ step: 'review' })}
        onCancel={() => navigate({ to: '/projects' })}
      />
    </RegisterShell>
  )
}
