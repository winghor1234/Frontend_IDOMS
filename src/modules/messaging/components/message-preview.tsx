import { useTranslation } from 'react-i18next'

import { fillSample } from '../model/messaging.rules'

/** "ຕົວຢ່າງ SMS": a phone bubble with the sample business filled in. */
export function SmsPreview({ body, sender }: { body: string; sender: string }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.messaging.compose',
  })
  return (
    <section className="rounded-lg border bg-card p-4">
      <h3 className="mb-3 font-semibold text-sm">{k('previewSms')}</h3>
      <div className="mx-auto max-w-72 rounded-3xl border-4 border-foreground/80 bg-muted p-3">
        <small className="block text-center text-muted-foreground">
          {sender} · {k('previewNow')}
        </small>
        <p className="mt-2 mb-0 whitespace-pre-wrap rounded-2xl rounded-tl-sm bg-card p-3 text-sm">
          {fillSample(body) || k('noBody')}
        </p>
      </div>
    </section>
  )
}

/** "ຕົວຢ່າງ Email": subject, sender line and body, with the department's footer. */
export function EmailPreview({
  subject,
  body,
  from,
  footer,
}: {
  subject: string
  body: string
  from: string
  footer?: string
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.messaging.compose',
  })
  return (
    <section className="rounded-lg border bg-card p-4">
      <h3 className="mb-3 font-semibold text-sm">{k('previewEmail')}</h3>
      <div className="rounded-md border">
        <div className="border-b px-3 py-2">
          <b className="block text-sm">
            {fillSample(subject) || k('noSubject')}
          </b>
          <small className="text-muted-foreground">{from}</small>
        </div>
        <p className="m-0 whitespace-pre-wrap px-3 py-3 text-sm">
          {fillSample(body) || k('noBody')}
        </p>
        {footer && (
          <small className="block border-t px-3 py-2 text-muted-foreground">
            {footer}
          </small>
        )}
      </div>
    </section>
  )
}
