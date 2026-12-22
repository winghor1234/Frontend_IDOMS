import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { authStore } from '@/core/auth/auth-store'
import { errorText } from '@/modules/common/api/errors'
import { CountTabs } from '@/modules/common/components/count-tabs'
import { SearchInput } from '@/modules/common/components/list-toolbar'
import { personaOf } from '@/modules/common/model/persona'
import { PageHeader } from '@/shared/components/layout/page-header'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import { useClaimComplaint, useDashboardTasks } from '../api/queries'
import { TaskRow } from '../components/task-row'
import { filterTasks } from '../model/dashboard.rules'
import { BUCKET_TABS, type DashboardTask } from '../model/types'

/** "ວຽກຂອງຂ້ອຍ" (design `Dash_Tasks`): every task waiting for the user, by urgency. */
export function TasksPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.overview' })
  const search = useSearch({ from: '/_app/dashboard/tasks' })
  const navigate = useNavigate({ from: '/dashboard/tasks' })
  const userId = authStore((s) => s.user?.id)
  const permissions = authStore((s) => s.permissions)
  const persona = personaOf((c) => permissions.includes(c))
  const tasks = useDashboardTasks()
  const claim = useClaimComplaint(userId)
  const tab = search.bucket ?? 'all'
  const q = search.q ?? ''
  const shown = filterTasks(tasks.data?.items ?? [], tab, q)
  const counts = tasks.data?.counts

  const onClaim = (task: DashboardTask) =>
    claim.mutate(task.ref_id, {
      onSuccess: () => toast.success(k('task.claimed')),
      onError: (e) => toast.error(errorText(e, t('modules.common.loadError'))),
    })

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('tasksTitle')}
        description={k('tasksDescription', { role: k(`persona.${persona}`) })}
        actions={
          <Button asChild variant="outline">
            <Link to="/dashboard">
              <ArrowLeft className="mr-2 size-4" />
              {k('home')}
            </Link>
          </Button>
        }
      />
      <div className="rounded-lg border bg-card">
        <CountTabs
          label={k('bucketsLabel')}
          tabs={BUCKET_TABS.map((b) => ({
            value: b,
            label: k(`bucket.${b}`),
            count: counts?.[b],
          }))}
          value={tab}
          onChange={(bucket) =>
            navigate({
              search: (s) => ({
                ...s,
                bucket: bucket === 'all' ? undefined : bucket,
              }),
              replace: true,
            })
          }
        />
        <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
          <SearchInput
            value={q}
            placeholder={k('searchTasks')}
            onChange={(v) =>
              navigate({
                search: (s) => ({ ...s, q: v || undefined }),
                replace: true,
              })
            }
          />
          <small className="ml-auto text-muted-foreground">
            {k('found', { count: shown.length })}
          </small>
        </div>
        <div className="px-4">
          {tasks.isLoading ? (
            <LoadingState />
          ) : shown.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <CheckCircle2 aria-hidden className="size-8 text-(--tone-ok)" />
              <h2 className="m-0 font-bold text-base">{k('noTasks')}</h2>
              <p className="m-0 text-muted-foreground text-sm">
                {k('noTasksHint')}
              </p>
              <Button
                variant="outline"
                onClick={() => navigate({ search: {}, replace: true })}
              >
                {k('allTasks')}
              </Button>
            </div>
          ) : (
            <div className="divide-y">
              {shown.map((task) => (
                <TaskRow
                  key={task.key}
                  t={task}
                  full
                  onClaim={onClaim}
                  claiming={claim.isPending}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
