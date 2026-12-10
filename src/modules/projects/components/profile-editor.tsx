import { useIsMutating, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Banner } from '@/modules/common/components/banner'
import { projectsKeys } from '../api/queries'
import {
  type ProjectDetail,
  REQUIRED_SECTIONS,
  SECTION_KEYS,
  type SectionKey,
} from '../model/types'
import {
  FORM_ID,
  PrevNextRow,
  SaveBar,
  type SaveIntent,
  SectionHeader,
} from './editor-bars'
import { NewProjectForm, type NewProjectProps } from './new-project-form'
import { SectionNav } from './section-nav'
import { SECTION_FORMS } from './sections'

export type { SaveIntent } from './editor-bars'

/**
 * The 7-section profile form (design `Biz` form): one section at a time, the completeness nav
 * on the side and a save bar. Every button saves the open section first. In registration the
 * primary "ກວດທວນ ແລະສົ່ງ" opens the review once sections 1–5 are complete (else it flags what is
 * missing and jumps there); in edit "ບັນທຶກການປ່ຽນແປງ" saves and closes. Before the draft exists
 * (`project` null) section 1 is the create form and `create.onCreated` takes over.
 */
export function ProfileEditor({
  project,
  create,
  mode,
  sec,
  onSec,
  onFinish,
  onCancel,
}: {
  project: ProjectDetail | null
  create?: NewProjectProps & {
    onCreated: (p: ProjectDetail, intent: SaveIntent) => void
  }
  mode: 'register' | 'edit'
  sec: SectionKey
  onSec: (sec: SectionKey) => void
  onFinish: () => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const busy = useIsMutating() > 0
  const intent = useRef<SaveIntent>('draft')
  const [tried, setTried] = useState(false)
  const missing = project?.missing_sections ?? REQUIRED_SECTIONS
  const register = mode === 'register'
  const onIntent = (i: SaveIntent) => {
    intent.current = i
  }

  function onSaved() {
    if (intent.current === 'next')
      return onSec(SECTION_KEYS[SECTION_KEYS.indexOf(sec) + 1])
    if (intent.current !== 'finish') return
    // The save just refreshed the cached detail; the prop still holds the old one.
    const fresh =
      project && qc.getQueryData<ProjectDetail>(projectsKeys.detail(project.id))
    const gaps = (fresh ?? project)?.missing_sections ?? []
    if (register && gaps.length) {
      setTried(true)
      onSec(gaps[0])
    } else onFinish()
  }

  const Form = SECTION_FORMS[sec]

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
      <div className="space-y-3">
        {tried && missing.length > 0 && (
          <Banner tone="bad" icon={AlertTriangle}>
            {t('modules.projects.editor.missing', {
              list: missing
                .map((m) => t(`modules.projects.sections.${m}.title`))
                .join(', '),
            })}
          </Banner>
        )}
        <section className="rounded-lg border bg-card">
          <SectionHeader sec={sec} />
          <div className="p-5">
            {project ? (
              <Form
                key={sec}
                project={project}
                formId={FORM_ID}
                onSaved={onSaved}
              />
            ) : (
              create && (
                <NewProjectForm
                  {...create}
                  formId={FORM_ID}
                  onCreated={(p) => create.onCreated(p, intent.current)}
                />
              )
            )}
          </div>
        </section>
        <PrevNextRow
          sec={sec}
          canGoBack={!!project}
          busy={busy}
          onSec={onSec}
          onIntent={onIntent}
        />
      </div>

      <SectionNav
        sections={project?.sections ?? null}
        sec={sec}
        onSec={onSec}
      />

      <SaveBar
        missing={missing.length}
        register={register}
        busy={busy}
        onCancel={onCancel}
        onIntent={onIntent}
      />
    </div>
  )
}
