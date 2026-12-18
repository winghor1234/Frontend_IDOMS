import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { dmy } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import type { ComplaintDetail } from '../model/types'
import { FormDialog } from './form-dialog'

/** "ລາຍລະອຽດຜູ້ຮ້ອງ": contact, address and earlier complaints from the same phone / email. */
export function WhoDialog({
  open,
  c,
  onClose,
}: {
  open: boolean
  c: ComplaintDetail
  onClose: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const who = c.complainant
  const row = (label: string, value: React.ReactNode) => (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="m-0">{value}</dd>
    </>
  )
  return (
    <FormDialog
      open={open}
      title={k('detail.whoDetail')}
      onCancel={onClose}
      footer={
        <Button asChild>
          <Link to="/messaging/new">{k('dialog.sendMessage')}</Link>
        </Button>
      }
    >
      <dl className="m-0 grid grid-cols-[8rem_1fr] gap-x-3 gap-y-2 text-sm">
        {row(k('dialog.whoName'), who.name ?? k('detail.noName'))}
        {row(
          k('dialog.whoPhone'),
          <span className="tabular-nums">{who.phone ?? '—'}</span>
        )}
        {row(k('dialog.whoEmail'), who.email ?? '—')}
        {row(k('dialog.whoPlace'), c.place ?? '—')}
        {row(
          k('dialog.whoPrevious'),
          who.previous.length === 0 ? (
            k('dialog.whoNone')
          ) : (
            <ul className="m-0 list-none space-y-1 p-0">
              {who.previous.map((p) => (
                <li key={p.id}>
                  <Link
                    to="/complaints/$complaintId"
                    params={{ complaintId: p.id }}
                    className="font-mono text-primary"
                    onClick={onClose}
                  >
                    {p.code}
                  </Link>{' '}
                  · {dmy(p.received_date)} · {k(`status.${p.status}`)}
                </li>
              ))}
            </ul>
          )
        )}
      </dl>
    </FormDialog>
  )
}
