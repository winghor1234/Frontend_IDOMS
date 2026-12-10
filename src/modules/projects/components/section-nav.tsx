import { CheckCircle2, MinusCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { Progress } from '@/shared/components/ui/progress'
import { completeness } from '../model/biz.rules'
import {
  REQUIRED_SECTIONS,
  SECTION_KEYS,
  type SectionKey,
} from '../model/types'

/** ຄວາມຄົບຖ້ວນ: the % of required sections done and a link per section with its state. */
export function SectionNav({
  sections,
  sec,
  onSec,
}: {
  /** null = the draft does not exist yet (only section 1 can be filled). */
  sections: Record<SectionKey, boolean> | null
  sec: SectionKey
  onSec: (sec: SectionKey) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.editor',
  })
  const { t: s } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.sections',
  })
  const pct = sections ? completeness(sections) : 0
  return (
    <nav
      aria-label={k('nav')}
      className="space-y-3 rounded-lg border bg-card p-4 lg:sticky lg:top-4"
    >
      <div>
        <b className="text-sm">{k('complete', { pct })}</b>
        <Progress value={pct} className="mt-2" />
        <p className="m-0 mt-1 text-muted-foreground text-xs">
          {k('requiredNote')}
        </p>
      </div>
      <ol className="m-0 list-none space-y-0.5 p-0">
        {SECTION_KEYS.map((key, i) => {
          const done = sections?.[key] ?? false
          const Mark = done ? CheckCircle2 : MinusCircle
          return (
            <li key={key}>
              <button
                type="button"
                aria-current={key === sec ? 'step' : undefined}
                disabled={!sections}
                onClick={() => onSec(key)}
                className={cn(
                  'flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted disabled:cursor-not-allowed disabled:hover:bg-transparent',
                  key === sec && 'bg-muted font-semibold'
                )}
              >
                <Mark
                  aria-hidden
                  className={cn(
                    'mt-0.5 size-4 shrink-0',
                    done ? 'text-(--tone-ok)' : 'text-muted-foreground'
                  )}
                />
                <span>
                  {i + 1}. {s(`${key}.title`)}
                  <span className="block font-normal text-muted-foreground text-xs">
                    {done
                      ? k('done')
                      : REQUIRED_SECTIONS.includes(key)
                        ? k('required')
                        : k('optional')}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
