import { Link, useNavigate } from '@tanstack/react-router'
import { Copy, FileText, Lock, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useCan } from '@/core/permissions/permission-hooks'
import { errorText } from '@/modules/common/api/errors'
import { Banner } from '@/modules/common/components/banner'
import { ConfirmDialog } from '@/modules/common/components/confirm-dialog'
import { NoResults } from '@/modules/common/components/no-results'
import { Chip } from '@/modules/common/components/status-chip'
import { dmy } from '@/modules/common/model/constants'
import { PageHeader } from '@/shared/components/layout/page-header'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Button } from '@/shared/components/ui/button'
import {
  useCopyTemplate,
  useDeleteTemplate,
  useTemplatesQuery,
} from '../api/queries'
import { MessagingNav } from '../components/messaging-nav'
import type { Template } from '../model/types'

/** ການແຈ້ງເຕືອນ ▸ ແມ່ແບບຂໍ້ຄວາມ: list, copy, delete (blocked while a rule uses it). */
export function TemplatesPage() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.messaging' })
  const canManage = useCan('messaging.manage')
  const navigate = useNavigate()
  const list = useTemplatesQuery()
  const copy = useCopyTemplate()
  const remove = useDeleteTemplate()
  const [deleting, setDeleting] = useState<Template | null>(null)
  const items = list.data?.items ?? []
  const fail = (e: unknown) =>
    toast.error(errorText(e, t('modules.common.loadError')))

  const doCopy = (tpl: Template) =>
    copy.mutateAsync(tpl.id).then((c) => {
      toast.success(k('templates.copied'))
      navigate({
        to: '/messaging/templates/$templateId',
        params: { templateId: c.id },
      })
    }, fail)

  const doDelete = () =>
    deleting &&
    remove.mutateAsync(deleting.id).then(() => {
      toast.success(k('templates.deleted'))
      setDeleting(null)
    }, fail)

  const createButton = canManage && (
    <Button asChild>
      <Link to="/messaging/templates/new">
        <Plus className="mr-2 size-4" />
        {k('templates.create')}
      </Link>
    </Button>
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title={k('templates.title')}
        description={k('templates.description')}
        actions={createButton}
      />
      <MessagingNav />
      {!canManage && (
        <Banner tone="info" icon={Lock}>
          {k('readOnlyManage')}
        </Banner>
      )}
      <section className="overflow-hidden rounded-lg border bg-card">
        {list.isLoading ? (
          <LoadingState />
        ) : items.length === 0 ? (
          <NoResults
            icon={FileText}
            title={k('templates.emptyTitle')}
            text={k('templates.emptyText')}
            action={createButton}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">
                    {k('templates.colName')}
                  </th>
                  <th className="px-3 py-2 font-medium">
                    {k('templates.colCategory')}
                  </th>
                  <th className="px-3 py-2 font-medium">
                    {k('templates.colChannels')}
                  </th>
                  <th className="px-3 py-2 font-medium">
                    {k('templates.colUpdated')}
                  </th>
                  <th className="px-3 py-2 font-medium">
                    {k('templates.colStatus')}
                  </th>
                  <th className="px-3 py-2 text-right font-medium">
                    {k('templates.colActions')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((tpl) => (
                  <tr key={tpl.id} className="border-t align-top">
                    <td className="px-3 py-2.5">
                      <Link
                        to="/messaging/templates/$templateId"
                        params={{ templateId: tpl.id }}
                        className="font-medium hover:underline"
                      >
                        {tpl.name}
                      </Link>
                      <small className="block text-muted-foreground">
                        {tpl.rules
                          ? k('templates.usedIn', { count: tpl.rules })
                          : k('templates.unused')}
                      </small>
                    </td>
                    <td className="px-3 py-2.5">
                      {k(`categoryShort.${tpl.category}`)}
                    </td>
                    <td className="px-3 py-2.5">
                      {tpl.channels.map((c) => k(`channel.${c}`)).join(', ')}
                    </td>
                    <td className="px-3 py-2.5 tabular-nums">
                      {dmy(tpl.updated_at)}
                    </td>
                    <td className="px-3 py-2.5">
                      <Chip tone={tpl.is_active ? 'ok' : 'muted'}>
                        {k(
                          tpl.is_active
                            ? 'templates.active'
                            : 'templates.inactive'
                        )}
                      </Chip>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-1">
                        <Button asChild size="sm" variant="ghost">
                          <Link
                            to="/messaging/templates/$templateId"
                            params={{ templateId: tpl.id }}
                          >
                            {canManage ? k('edit') : k('view')}
                          </Link>
                        </Button>
                        {canManage && (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={copy.isPending}
                              onClick={() => doCopy(tpl)}
                            >
                              <Copy className="mr-1 size-3.5" />
                              {k('templates.copy')}
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              disabled={tpl.rules > 0}
                              title={
                                tpl.rules > 0
                                  ? k('templates.deleteBlocked')
                                  : k('templates.delete')
                              }
                              aria-label={
                                tpl.rules > 0
                                  ? k('templates.deleteBlocked')
                                  : k('templates.delete')
                              }
                              onClick={() => setDeleting(tpl)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <ConfirmDialog
        open={!!deleting}
        title={k('templates.deleteTitle', { name: deleting?.name ?? '' })}
        text={k('templates.deleteText')}
        confirm={k('templates.delete')}
        danger
        busy={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={doDelete}
      />
    </div>
  )
}
