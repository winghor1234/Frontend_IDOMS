import { Loader2, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorText } from '@/modules/common/api/errors'
import { filesApi } from '@/modules/common/api/files'
import { Chip } from '@/modules/common/components/status-chip'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { useAddDocument, useRemoveDocument } from '../../api/queries'
import { DOCUMENT_TYPES, type DocumentType } from '../../model/types'
import type { SectionProps } from './shared'

export function DocumentsSection({ project, onDone }: SectionProps) {
  const { t } = useTranslation()
  const add = useAddDocument(project.id)
  const remove = useRemoveDocument(project.id)
  const [busyType, setBusyType] = useState<DocumentType | null>(null)
  const [otherTitle, setOtherTitle] = useState('')

  async function upload(type: DocumentType, files: FileList | null) {
    if (!files?.length) return
    if (type === 'OTHER' && !otherTitle.trim()) {
      toast.error(t('modules.projects.docs.otherTitleRequired'))
      return
    }
    setBusyType(type)
    try {
      for (const file of Array.from(files)) {
        const uploaded = await filesApi.upload(file)
        await add.mutateAsync({
          doc_type: type,
          file_id: String(uploaded.id),
          title: type === 'OTHER' ? otherTitle.trim() : file.name,
        })
      }
      toast.success(t('modules.projects.docs.uploaded'))
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    } finally {
      setBusyType(null)
    }
  }

  async function openFile(fileId: string) {
    try {
      const f = await filesApi.get(fileId)
      if (f.url) window.open(f.url, '_blank', 'noopener')
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <div>
      {DOCUMENT_TYPES.map((type) => {
        const docs = project.documents.filter((d) => d.doc_type === type)
        return (
          <div
            key={type}
            className="mb-2.5 space-y-2 rounded-xl border bg-card px-4 py-3"
          >
            <b className="block">
              {t(`modules.projects.docs.${type}`)}
              {type !== 'OTHER' && (
                <span className="font-normal text-muted-foreground">
                  {' '}
                  ({t('modules.projects.docs.accept')})
                </span>
              )}
            </b>
            {type === 'OTHER' && (
              <Input
                placeholder={t('modules.projects.docs.otherTitle')}
                value={otherTitle}
                onChange={(e) => setOtherTitle(e.target.value)}
              />
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                asChild
                variant="outline"
                size="sm"
                disabled={busyType !== null}
              >
                <label className="cursor-pointer">
                  {busyType === type ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t('modules.projects.docs.uploading')}
                    </>
                  ) : (
                    t('modules.projects.docs.choose')
                  )}
                  <input
                    type="file"
                    multiple
                    hidden
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => {
                      void upload(type, e.target.files)
                      e.target.value = ''
                    }}
                  />
                </label>
              </Button>
              {docs.length === 0 && (
                <span className="text-muted-foreground text-sm">
                  {t('modules.projects.docs.none')}
                </span>
              )}
              {docs.map((d) => (
                <Chip key={d.id} tone="accent" className="gap-1">
                  <button
                    type="button"
                    className="underline-offset-2 hover:underline"
                    onClick={() => openFile(d.file_id)}
                  >
                    {d.title ?? d.filename ?? d.id}
                  </button>
                  {project.editable && (
                    <button
                      type="button"
                      aria-label="remove"
                      className="pl-1"
                      disabled={remove.isPending}
                      onClick={() =>
                        remove.mutate(d.id, {
                          onError: (e) => toast.error(errorText(e, '')),
                        })
                      }
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </Chip>
              ))}
            </div>
          </div>
        )
      })}
      <Button className="mt-2" onClick={onDone}>
        {t('modules.projects.docs.done')}
      </Button>
    </div>
  )
}
