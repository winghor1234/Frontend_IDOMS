import { Copy } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'

import { useCopy } from '../model/use-copy'

/** Label + read-only value + copy button — the console's `CopyableField`. */
export function CopyableField({
  label,
  value,
}: {
  label: string
  value: string
}) {
  const { t } = useTranslation()
  const copy = useCopy()
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <div className="flex gap-2">
        <Input
          readOnly
          value={value}
          aria-label={label}
          // One click selects the whole value for a manual copy when the clipboard is denied.
          onFocus={(e) => e.currentTarget.select()}
          className="font-mono text-sm"
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={t('users.signIn.success.copy')}
          onClick={() =>
            void copy(value, t('users.signIn.success.copied', { label }))
          }
        >
          <Copy className="size-4" />
        </Button>
      </div>
    </div>
  )
}
