import { Link } from '@tanstack/react-router'
import { Paperclip } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useOpenFile } from '@/modules/common/hooks/use-open-file'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import type { ExtensionDetail } from '../model/types'

/** ເຫດຜົນ + who recorded it, the obligation, the type and the attached letter. */
export function ExtensionReasonCard({ x }: { x: ExtensionDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.extensions',
  })
  const open = useOpenFile()
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{k('detail.reason')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <p className="m-0 whitespace-pre-line">{x.reason}</p>
        <dl className="m-0 grid gap-2 sm:grid-cols-3">
          <Fact label={k('detail.recorder')}>{x.created_by?.name ?? '—'}</Fact>
          <Fact label={k('detail.obligation')}>
            <Link
              to="/obligations/$obligationId"
              params={{ obligationId: x.obligation.id }}
              className="font-mono text-primary"
            >
              {x.obligation.code}
            </Link>
          </Fact>
          <Fact label={k('detail.typeLabel')}>{k(`type.${x.type}`)}</Fact>
        </dl>
        <div className="space-y-2">
          <h3 className="m-0 font-semibold text-sm">{k('detail.docs')}</h3>
          {x.documents.length ? (
            <ul className="m-0 list-none space-y-2 p-0">
              {x.documents.map((d) => (
                <li key={d.id}>
                  <button
                    type="button"
                    onClick={() => open(d.file_id)}
                    className="flex w-full items-center gap-2 rounded-md border px-3 py-2 text-left hover:bg-muted"
                  >
                    <Paperclip
                      aria-hidden
                      className="size-4 text-muted-foreground"
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {d.title ?? d.filename ?? d.id}
                    </span>
                    <span className="text-primary">{k('detail.open')}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 text-muted-foreground">{k('detail.noDocs')}</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function Fact({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div>
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="m-0 font-medium">{children}</dd>
    </div>
  )
}
