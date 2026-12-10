import { Link, useNavigate, useParams, useSearch } from '@tanstack/react-router'
import { ChevronRight, Lock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useCan } from '@/core/permissions/permission-hooks'
import { Banner } from '@/modules/common/components/banner'
import { DetailTitle } from '@/modules/common/components/detail-title'
import { ProfileEditor } from '../components/profile-editor'
import { ProjectLoader } from '../components/project-loader'
import type { ProjectDetail, SectionKey } from '../model/types'

/** ແກ້ໄຂຂໍ້ມູນໜ່ວຍທຸລະກິດ (design `Biz` edit): the profile form of a registered business. */
export function ProjectEditPage() {
  const { projectId } = useParams({ from: '/_app/projects/$projectId/edit' })
  return (
    <ProjectLoader id={projectId}>{(p) => <EditView p={p} />}</ProjectLoader>
  )
}

function EditView({ p }: { p: ProjectDetail }) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.projects' })
  const search = useSearch({ from: '/_app/projects/$projectId/edit' })
  const navigate = useNavigate()
  const canEdit = useCan('projects.manage') && p.editable
  const toDetail = () =>
    navigate({ to: '/projects/$projectId', params: { projectId: p.id } })
  const onSec = (sec: SectionKey) =>
    navigate({
      to: '/projects/$projectId/edit',
      params: { projectId: p.id },
      search: { sec },
      replace: true,
    })

  return (
    <div className="space-y-5">
      <DetailTitle
        listTo="/projects"
        listLabel={k('list.title')}
        trail={
          <>
            <Link
              to="/projects/$projectId"
              params={{ projectId: p.id }}
              className="hover:text-foreground"
            >
              {p.company.name}
            </Link>
            <ChevronRight aria-hidden className="size-3.5" />
          </>
        }
        current={k('edit.crumb')}
        backLabel={t('modules.common.back')}
        title={k('edit.title')}
        sub={`${p.company.name} · ${t('modules.common.tin')} ${p.company.tin}`}
      />
      {canEdit ? (
        <ProfileEditor
          project={p}
          mode="edit"
          sec={search.sec ?? 'basic'}
          onSec={onSec}
          onFinish={toDetail}
          onCancel={toDetail}
        />
      ) : (
        <Banner tone="info" icon={Lock}>
          {k('edit.locked')}
        </Banner>
      )}
    </div>
  )
}
