import { Copy } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'

/** A setup / reset link that was not emailed — the administrator hands it over. */
export function LinkDialog({
  url,
  onClose,
}: {
  url: string | null
  onClose: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.users.link',
  })
  const copy = async () => {
    await navigator.clipboard.writeText(url ?? '')
    toast.success(k('copied'))
  }
  return (
    <Dialog open={Boolean(url)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{k('title')}</DialogTitle>
          <DialogDescription>{k('text')}</DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <Input readOnly value={url ?? ''} aria-label={k('title')} />
          <Button variant="outline" onClick={copy}>
            <Copy className="mr-1 size-4" />
            {k('copy')}
          </Button>
        </div>
        <DialogFooter>
          <Button onClick={onClose}>{k('done')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
