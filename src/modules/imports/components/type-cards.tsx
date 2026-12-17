import { Link } from '@tanstack/react-router'
import { Download, Upload } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { dmy } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import { importsApi } from '../api/client'
import type { ImportSummary } from '../model/types'

/** The dashboard's three kinds: what they hold, the last import, template and "ນຳເຂົ້າ". */
export function TypeCards({ types }: { types: ImportSummary['types'] }) {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.imports' })
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {types.map((c) => (
        <article
          key={c.type}
          className="flex flex-col gap-2 rounded-lg border bg-card p-4"
        >
          <strong>{k(`type.${c.type}`)}</strong>
          <span className="text-muted-foreground text-sm">
            {k(`typeDesc.${c.type}`)}
          </span>
          <span className="text-muted-foreground text-xs">
            {k('lastTime', {
              value: c.last ? `${c.last.code} · ${dmy(c.last.at)}` : k('never'),
            })}
          </span>
          <div className="mt-auto flex flex-wrap gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                importsApi
                  .template(c.type)
                  .catch((e) => toast.error(errorText(e, k('actionError'))))
              }
            >
              <Download className="mr-2 size-4" />
              {k('template')}
            </Button>
            {c.can_run && (
              <Button asChild size="sm">
                <Link to="/imports/new" search={{ type: c.type }}>
                  <Upload className="mr-2 size-4" />
                  {k('import')}
                </Link>
              </Button>
            )}
          </div>
        </article>
      ))}
    </div>
  )
}
