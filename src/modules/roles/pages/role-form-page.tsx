import { useNavigate, useParams, useSearch } from '@tanstack/react-router'
import { AlertTriangle, CheckCircle2, Lock, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { cn } from '@/core/utils/cn'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { DetailTitle } from '@/modules/common/components/detail-title'
import { Field, FormGrid } from '@/modules/common/components/field'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { useRole, useRoles, useRoleWrite } from '../api/queries'
import { FormSummary } from '../components/form-summary'
import { PermissionEditor } from '../components/permission-editor'
import { useMatrix } from '../hooks/use-matrix'
import {
  changeCount,
  formProblems,
  isNameTaken,
  PRESETS,
  type Preset,
  presetCodes,
  type RoleDraft,
} from '../model/roles.rules'
import type { Role } from '../model/types'

const EMPTY: RoleDraft = { name: '', description: '', codes: new Set() }

const draftOf = (r: Role, name = r.name): RoleDraft => ({
  name,
  description: r.description ?? '',
  codes: new Set(r.permission_codes),
})

/** "ສ້າງບົດບາດ" — blank, or a copy of `?from=` ("ສຳເນົາ"). */
export function RoleCreatePage() {
  const { from } = useSearch({ from: '/_app/platform/roles/create' })
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.roles' })
  const source = useRole(from)
  const { ready } = useMatrix()
  if (!ready || (from && !source.data)) return null
  const base = source.data
    ? draftOf(source.data, k('copyOf', { name: source.data.name }))
    : EMPTY
  return <RoleForm key={from ?? 'new'} base={base} />
}

/** "ແກ້ໄຂບົດບາດ" — custom roles only; system roles are locked. */
export function RoleEditPage() {
  const { roleId } = useParams({ from: '/_app/platform/roles/$roleId/edit' })
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.roles' })
  const role = useRole(roleId).data
  const { ready } = useMatrix()
  if (!role || !ready) return null
  if (role.is_system)
    return (
      <Banner tone="info" icon={Lock}>
        {k('systemLocked')}
      </Banner>
    )
  return <RoleForm key={role.id} base={draftOf(role)} editing={role} />
}

function RoleForm({ base, editing }: { base: RoleDraft; editing?: Role }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.roles' })
  const navigate = useNavigate()
  const roles = useRoles().data ?? []
  const { matrix } = useMatrix()
  const write = useRoleWrite()
  const [draft, setDraft] = useState<RoleDraft>(base)
  const [preset, setPreset] = useState<Preset | null>(null)
  const [undo, setUndo] = useState<ReadonlySet<string> | null>(null)
  const [tried, setTried] = useState(false)

  const dup = isNameTaken(roles, draft.name, editing?.id)
  const problems = formProblems(draft, dup)
  const changes = changeCount(base, draft)
  const title = k(editing ? 'form.editTitle' : 'form.createTitle')

  const setCodes = (codes: Set<string>, picked: Preset | null = null) => {
    setUndo(draft.codes)
    setPreset(picked)
    setDraft({ ...draft, codes })
  }

  async function save() {
    if (problems.length) return setTried(true)
    const body = {
      name: draft.name.trim(),
      description: draft.description.trim() || null,
      permission_codes: [...draft.codes],
    }
    try {
      const saved = editing
        ? await write.mutateAsync({ kind: 'update', id: editing.id, body })
        : await write.mutateAsync({
            kind: 'create',
            body: { ...body, description: body.description ?? undefined },
          })
      toast.success(k(editing ? 'toast.saved' : 'toast.created'))
      if (saved)
        navigate({
          to: '/platform/roles/$roleId',
          params: { roleId: saved.id },
          search: { saved: true },
        })
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  const cancel = () =>
    editing
      ? navigate({
          to: '/platform/roles/$roleId',
          params: { roleId: editing.id },
        })
      : navigate({ to: '/platform/roles' })

  return (
    <div className="space-y-5 pb-20">
      <DetailTitle
        listTo="/platform/roles"
        listLabel={k('title')}
        current={title}
        backLabel={k('back')}
        title={title}
        sub={k('form.description')}
      />

      {tried && problems.length > 0 && (
        <Banner tone="bad" icon={AlertTriangle}>
          {k('form.cantSave', {
            list: problems.map((p) => k(`problem.${p}`)).join(', '),
          })}
        </Banner>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-4">
          <section className="space-y-4 rounded-lg border bg-card p-4">
            <FormGrid>
              <Field label={`${k('form.name')} *`} htmlFor="role-name">
                <Input
                  id="role-name"
                  value={draft.name}
                  placeholder={k('form.namePlaceholder')}
                  aria-invalid={dup || (tried && !draft.name.trim())}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
                {dup && (
                  <span role="alert" className="text-(--tone-bad) text-xs">
                    {k('form.dup')}
                  </span>
                )}
              </Field>
              <Field label={k('form.desc')} htmlFor="role-desc">
                <Input
                  id="role-desc"
                  value={draft.description}
                  maxLength={300}
                  placeholder={k('form.descPlaceholder')}
                  onChange={(e) =>
                    setDraft({ ...draft, description: e.target.value })
                  }
                />
              </Field>
            </FormGrid>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-sm">{k('form.startFrom')}</span>
              {PRESETS.map((p) => {
                const codes = presetCodes(p, matrix, roles)
                if (!codes) return null
                return (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={preset === p}
                    onClick={() => setCodes(new Set(codes), p)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-sm',
                      'aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary'
                    )}
                  >
                    {k(`preset.${p}`)}
                  </button>
                )
              })}
              {undo && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setDraft({ ...draft, codes: undo })
                    setUndo(null)
                    setPreset(null)
                  }}
                >
                  <Undo2 className="mr-1 size-4" />
                  {k('form.undo')}
                </Button>
              )}
            </div>
          </section>
          <PermissionEditor
            matrix={matrix}
            codes={draft.codes}
            onChange={(c) => setCodes(c)}
          />
        </div>
        <FormSummary matrix={matrix} codes={draft.codes} />
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 flex flex-wrap items-center justify-between gap-2 border-t bg-card px-6 py-3 md:left-(--sidebar-width)">
        <span className="flex items-center gap-2 text-sm">
          {problems.length ? (
            <AlertTriangle aria-hidden className="size-4 text-(--tone-warn)" />
          ) : (
            <CheckCircle2 aria-hidden className="size-4 text-(--tone-ok)" />
          )}
          {problems.length
            ? k('form.missing', {
                list: problems.map((p) => k(`problem.${p}`)).join(', '),
              })
            : changes
              ? k(editing ? 'form.changesEdit' : 'form.changes', {
                  n: changes,
                  members: editing?.member_count ?? 0,
                })
              : k('form.noChanges')}
        </span>
        <div className="flex gap-2">
          <Button variant="outline" onClick={cancel}>
            {k('form.cancel')}
          </Button>
          <Button onClick={save} disabled={write.isPending}>
            {k(editing ? 'form.save' : 'form.create')}
          </Button>
        </div>
      </div>
    </div>
  )
}
