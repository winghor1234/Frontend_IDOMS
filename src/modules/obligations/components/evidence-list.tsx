import { Paperclip, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { FilePickButton } from '@/modules/common/components/file-pick-button'
import { useOpenFile } from '@/modules/common/hooks/use-open-file'
import type { useEvidence } from '../hooks/use-evidence'

/** ຫຼັກຖານປະກອບ: the files (open / remove) and "ແນບຫຼັກຖານ" — form section 3 and the detail tab. */
export function EvidenceList({
  evidence,
  canAdd,
  canRemove,
}: {
  evidence: ReturnType<typeof useEvidence>
  canAdd: boolean
  canRemove: boolean
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.obligations.evidence',
  })
  const open = useOpenFile()
  const { items, add, remove, uploading } = evidence
  return (
    <div className="space-y-3">
      <ul className="m-0 list-none space-y-2 p-0">
        {items.map((e) => (
          <li
            key={e.key}
            className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
          >
            <Paperclip aria-hidden className="size-4 text-muted-foreground" />
            <button
              type="button"
              className="min-w-0 flex-1 truncate text-left hover:underline"
              onClick={() => open(e.fileId)}
            >
              {e.name}
            </button>
            {canRemove && (
              <button
                type="button"
                aria-label={k('remove', { name: e.name })}
                onClick={() => remove(e.key)}
              >
                <X className="size-4" />
              </button>
            )}
          </li>
        ))}
        {!items.length && (
          <li className="text-muted-foreground text-sm">{k('none')}</li>
        )}
      </ul>
      {canAdd && (
        <FilePickButton
          label={k('add')}
          busyLabel={k('uploading')}
          busy={uploading}
          onFiles={add}
        />
      )}
    </div>
  )
}
