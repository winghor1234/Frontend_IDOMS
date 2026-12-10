import { Lock } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { formatDate } from '@/core/utils/date'
import { errorText } from '@/modules/common/api/errors'
import { Chip } from '@/modules/common/components/status-chip'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import { useAddApprovalComment } from '../api/queries'
import type { ApprovalComment } from '../model/types'

/** ຄຳເຫັນ — internal notes between staff on one request. */
export function CommentsCard({
  requestId,
  comments,
}: {
  requestId: string
  comments: ApprovalComment[]
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.approvals.comments',
  })
  const [body, setBody] = useState('')
  const add = useAddApprovalComment(requestId)

  async function send() {
    if (!body.trim()) return
    try {
      await add.mutateAsync(body.trim())
      setBody('')
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">{k('title')}</CardTitle>
        <Chip tone="muted" icon={Lock}>
          {k('internal')}
        </Chip>
      </CardHeader>
      <CardContent className="space-y-3">
        {comments.length ? (
          <ul className="m-0 list-none space-y-3 p-0">
            {comments.map((c) => (
              <li
                key={c.id}
                className="rounded-lg bg-muted/50 px-3 py-2 text-sm"
              >
                <div className="flex flex-wrap justify-between gap-2 text-muted-foreground text-xs">
                  <b className="text-foreground">{c.author?.name ?? '—'}</b>
                  <span>{formatDate(c.created_at)}</span>
                </div>
                <p className="m-0 mt-1 whitespace-pre-line">{c.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 text-muted-foreground text-sm">{k('empty')}</p>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="approval-comment">{k('write')}</Label>
          <Textarea
            id="approval-comment"
            value={body}
            maxLength={2000}
            placeholder={k('placeholder')}
            onChange={(e) => setBody(e.target.value)}
          />
          <div className="flex justify-end">
            <Button
              size="sm"
              disabled={!body.trim() || add.isPending}
              onClick={send}
            >
              {k('send')}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
