import { Link } from '@tanstack/react-router'
import { CheckCircle2, Copy } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { SummaryStrip } from '@/modules/common/components/summary-strip'
import { Button } from '@/shared/components/ui/button'

export interface Created {
  id: string
  name: string
  username: string
  email: string
  method: 'link' | 'password'
  /** The setup link when it was NOT emailed — shown once to hand over. */
  link: string | null
}

/** "ເພີ່ມຜູ້ໃຊ້ແລ້ວ" — how the new person signs in the first time. */
export function UserCreated({
  created: c,
  onNext,
}: {
  created: Created
  onNext: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.users.done',
  })
  const link = c.method === 'link'
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border bg-card px-6 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-lg bg-(--tone-ok-bg) text-(--tone-ok)">
        <CheckCircle2 aria-hidden className="size-6" />
      </span>
      <h2 className="m-0 font-bold text-lg">{k('title')}</h2>
      <p className="m-0 text-sm">
        {k('text', { name: c.name, username: c.username })}
      </p>
      <div className="w-full max-w-md text-left">
        <SummaryStrip
          cells={[
            {
              label: k('method'),
              value: link ? k('linkTo', { email: c.email }) : k('tempPw'),
            },
            {
              label: k('password'),
              value: link ? k('setsOwn') : k('handOver'),
            },
          ]}
        />
      </div>
      {c.link && (
        <Button
          variant="outline"
          onClick={async () => {
            await navigator.clipboard.writeText(c.link ?? '')
            toast.success(k('copied'))
          }}
        >
          <Copy className="mr-1 size-4" />
          {k('copyLink')}
        </Button>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild>
          <Link to="/platform/users/$userId" params={{ userId: c.id }}>
            {k('open')}
          </Link>
        </Button>
        <Button variant="outline" onClick={onNext}>
          {k('next')}
        </Button>
        <Button asChild variant="ghost">
          <Link to="/platform/users">{k('list')}</Link>
        </Button>
      </div>
    </div>
  )
}
