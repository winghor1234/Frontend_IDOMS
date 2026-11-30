import {
  Check,
  ClipboardCopy,
  Info,
  MailCheck,
  ShieldAlert,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useFormatDate } from '@/core/utils/date'
import { Button } from '@/shared/components/ui/button'

import {
  type IssuedMember,
  signInDetailsText,
  signInUrlFor,
} from '../model/sign-in-details'
import { useCopy } from '../model/use-copy'
import { CopyableField } from './CopyableField'

/**
 * The create page's "done" state: who was added, the sign-in ID(s), and EITHER the setup link
 * OR the password the admin set — shown this once, since the server never returns it — plus
 * "Copy sign-in details", one text block to paste into WhatsApp / LINE. Modeled on the
 * console's org-create panel.
 */
export function CredentialSuccessPanel({
  issued,
  onAddAnother,
  onDone,
}: {
  issued: IssuedMember
  onAddAnother: () => void
  onDone: () => void
}) {
  const { t } = useTranslation()
  const formatDate = useFormatDate()
  const copy = useCopy()
  const signInUrl = signInUrlFor(issued.inviteUrl, window.location.origin)

  return (
    <div className="surface-hero space-y-5 p-6">
      <div className="flex items-start gap-3">
        <span className="icon-tile size-9 shrink-0">
          <Check className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="font-medium text-sm">
            {t('users.signIn.success.title', { name: issued.label })}
          </p>
          <p className="text-muted-foreground text-sm">
            {issued.credential === 'password'
              ? t('users.signIn.success.passwordDesc')
              : t('users.signIn.success.inviteDesc', {
                  date: issued.expiresAt ? formatDate(issued.expiresAt) : '',
                })}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {issued.username ? (
          <CopyableField
            label={t('users.signIn.username')}
            value={issued.username}
          />
        ) : null}
        {issued.email ? (
          <CopyableField label={t('users.form.email')} value={issued.email} />
        ) : null}
        {issued.password ? (
          <CopyableField
            label={t('users.signIn.success.password')}
            value={issued.password}
          />
        ) : null}
        {issued.inviteUrl ? (
          <CopyableField
            label={t('users.signIn.success.setupLink')}
            value={issued.inviteUrl}
          />
        ) : null}
      </div>

      <DeliveryNote issued={issued} />

      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
        <Button
          variant="outline"
          leadingIcon={<ClipboardCopy />}
          onClick={() =>
            void copy(
              signInDetailsText(t, issued, signInUrl),
              t('users.signIn.success.detailsCopied')
            )
          }
        >
          {t('users.signIn.success.copyDetails')}
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={onAddAnother}>
            {t('users.create.inviteAnother')}
          </Button>
          <Button onClick={onDone}>{t('users.create.done')}</Button>
        </div>
      </div>
    </div>
  )
}

const NOTE =
  'flex items-start gap-2 rounded-md border px-3 py-2 text-xs [&>svg]:mt-px [&>svg]:size-3.5 [&>svg]:shrink-0'

function DeliveryNote({ issued }: { issued: IssuedMember }) {
  const { t } = useTranslation()
  if (issued.credential === 'password') {
    return (
      <p
        className={`${NOTE} border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300`}
      >
        <ShieldAlert />
        <span>
          {t('users.signIn.success.passwordOnce')}
          {issued.mustChangePassword
            ? ` ${t('users.signIn.success.mustChangeNote')}`
            : ''}
        </span>
      </p>
    )
  }
  if (issued.emailed && issued.email) {
    return (
      <p
        className={`${NOTE} border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300`}
      >
        <MailCheck />
        {t('users.create.emailedTo', { email: issued.email })}
      </p>
    )
  }
  return (
    <p className={`${NOTE} bg-muted/30 text-muted-foreground`}>
      <Info />
      {t('users.signIn.success.notEmailed')}
    </p>
  )
}
