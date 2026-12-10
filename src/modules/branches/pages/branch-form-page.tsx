import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { AlertTriangle, CheckCircle2, ChevronRight, Pencil } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { Button } from '@/shared/components/ui/button'
import { branchesApi } from '../api/client'
import { useBranch, useBranchCheck, useBranchWrite } from '../api/queries'
import {
  BasicSection,
  ContactSection,
  PreviewCard,
  SectionNav,
  StatusSection,
} from '../components/branch-form-sections'
import {
  type BranchDraft,
  branchPayload,
  branchProblems,
  changedIn,
  draftOf,
  EMPTY_DRAFT,
  SECTIONS,
  type SectionKey,
} from '../model/branches.rules'
import type { BranchDetail } from '../model/types'

/** `/branches/new`. */
export function BranchCreatePage() {
  return <BranchForm initial={EMPTY_DRAFT} />
}

/** `/branches/$branchId/edit`. */
export function BranchEditPage() {
  const { branchId } = useParams({ from: '/_app/branches/$branchId/edit' })
  const { data: b } = useBranch(branchId)
  if (!b) return null
  return <BranchForm key={b.id} branch={b} initial={draftOf(b)} />
}

/** Create / edit form (design `Br` form): sections, preview, section nav, save bar. */
function BranchForm({
  initial,
  branch,
}: {
  initial: BranchDraft
  branch?: BranchDetail
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.branches.form',
  })
  const navigate = useNavigate()
  const [d, setD] = useState(initial)
  const [tried, setTried] = useState(false)
  const [current, setCurrent] = useState<SectionKey>('basic')
  const write = useBranchWrite((body: BranchDraft) =>
    branch
      ? branchesApi.update(branch.id, branchPayload(body, initial))
      : branchesApi.create(branchPayload(body))
  )
  const takenBy =
    useBranchCheck(d.code, branch?.id).data?.taken_by?.name ?? null
  const set = (patch: Partial<BranchDraft>) => setD((s) => ({ ...s, ...patch }))

  const problems = branchProblems(d, Boolean(takenBy))
  const bad = (p: (typeof problems)[number]) =>
    problems.includes(p) && (tried || p === 'email' || p === 'coords')
  const keys: SectionKey[] = branch
    ? ['basic', 'contact', 'status']
    : ['basic', 'contact']
  const nav = keys.map((key) => ({
    key,
    label: k(key),
    changed: changedIn(initial, d, SECTIONS[key].fields),
    missing: SECTIONS[key].required.filter((p) => problems.includes(p)).length,
  }))
  const changes = nav.reduce((n, s) => n + s.changed, 0)
  const list = problems.map((p) => k(`problem.${p}`)).join(', ')
  const title = k(branch ? 'editTitle' : 'addTitle')

  function pick(key: string) {
    setCurrent(key as SectionKey)
    document
      .getElementById(`br-${key}`)
      ?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }

  async function save() {
    setTried(true)
    if (problems.length) return
    try {
      const saved = await write.mutateAsync(d)
      toast.success(
        t(`modules.branches.toast.${branch ? 'saved' : 'added'}`, {
          name: saved.name,
        })
      )
      navigate({ to: '/branches/$branchId', params: { branchId: saved.id } })
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  const cancel = () =>
    branch
      ? navigate({ to: '/branches/$branchId', params: { branchId: branch.id } })
      : navigate({ to: '/branches' })

  return (
    <div className="space-y-5 pb-24">
      <nav
        aria-label="breadcrumb"
        className="flex items-center gap-1 text-muted-foreground text-sm"
      >
        <Link to="/branches" className="hover:text-foreground">
          {t('modules.branches.nav')}
        </Link>
        <ChevronRight aria-hidden className="size-3.5" />
        <b className="text-foreground">{title}</b>
      </nav>
      <div>
        <h1 className="m-0 font-bold text-xl">{title}</h1>
        <p className="m-0 text-muted-foreground text-sm">
          {branch ? `${branch.name} · ${branch.code}` : k('addDesc')}
        </p>
      </div>

      {tried && problems.length > 0 && (
        <Banner tone="bad" icon={AlertTriangle}>
          {k('fix', { list })}
        </Banner>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <BasicSection
            d={d}
            set={set}
            bad={bad}
            takenBy={takenBy}
            active={current === 'basic'}
          />
          <ContactSection
            d={d}
            set={set}
            bad={bad}
            active={current === 'contact'}
          />
          {branch && (
            <StatusSection
              d={d}
              set={set}
              wasMain={branch.is_main}
              active={current === 'status'}
            />
          )}
        </div>
        <aside className="h-fit space-y-4 lg:sticky lg:top-4">
          <PreviewCard d={d} />
          <SectionNav
            items={nav}
            current={current}
            tried={tried}
            onPick={pick}
          />
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 flex flex-wrap items-center justify-between gap-2 border-t bg-card px-6 py-3 md:left-(--sidebar-width)">
        <span className="flex items-center gap-2 text-sm">
          {problems.length ? (
            <AlertTriangle aria-hidden className="size-4 text-(--tone-warn)" />
          ) : changes ? (
            <Pencil aria-hidden className="size-4 text-(--tone-ok)" />
          ) : (
            <CheckCircle2 aria-hidden className="size-4 text-(--tone-ok)" />
          )}
          {problems.length
            ? k('missing', { list })
            : changes
              ? k('changes', { n: changes })
              : k('noChanges')}
        </span>
        <div className="flex gap-2">
          <Button variant="outline" onClick={cancel}>
            {k('cancel')}
          </Button>
          <Button onClick={save} disabled={write.isPending}>
            {k(branch ? 'save' : 'create')}
          </Button>
        </div>
      </div>
    </div>
  )
}
