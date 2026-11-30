import { AlertTriangle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/shared/components/ui/button'

/**
 * `title` and `retryLabel` are optional and default to a translated version of the English
 * strings this component always hardcoded, so an untranslated call site now reads in the
 * viewer's language instead of English chrome around a translated message.
 */
export function ErrorState({
  message,
  title,
  retryLabel,
  onRetry,
}: {
  message?: string
  title?: string
  retryLabel?: string
  onRetry?: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="motion-rise flex flex-col items-center justify-center px-6 py-14 text-center sm:py-16">
      <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive ring-1 ring-destructive/20">
        <AlertTriangle className="size-7" aria-hidden />
      </div>
      <h3 className="font-semibold text-base tracking-tight">
        {title ?? t('errors.title')}
      </h3>
      <p className="mt-1.5 max-w-sm text-pretty text-muted-foreground text-sm leading-relaxed">
        {message ?? t('errors.defaultMessage')}
      </p>
      {onRetry && (
        <Button variant="outline" className="mt-5" onClick={onRetry}>
          {retryLabel ?? t('errors.retryLabel')}
        </Button>
      )}
    </div>
  )
}
