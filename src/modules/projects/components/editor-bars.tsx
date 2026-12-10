import {
  AlertTriangle,
  Bell,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  type LucideIcon,
  MapPin,
  Paperclip,
  ShieldCheck,
  UserRound,
  Wallet,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui/button'
import { SECTION_KEYS, type SectionKey } from '../model/types'

/* The fixed parts around the profile editor's section form (design `Biz` form). */

/** The `<form id>` every section renders; the buttons below submit it with `form=`. */
export const FORM_ID = 'biz-section-form'

/** What the button that submitted the section asked for once it is saved. */
export type SaveIntent = 'draft' | 'next' | 'finish'

type OnIntent = (intent: SaveIntent) => void

const SECTION_ICON: Record<SectionKey, LucideIcon> = {
  basic: Building2,
  location: MapPin,
  contact: UserRound,
  legal: ShieldCheck,
  payment: Wallet,
  notify: Bell,
  documents: Paperclip,
}

/** Submits the open section's form, remembering why (see `SaveIntent`). */
function SaveButton({
  intent,
  onIntent,
  ...props
}: React.ComponentProps<typeof Button> & {
  intent: SaveIntent
  onIntent: OnIntent
}) {
  return (
    <Button
      {...props}
      type="submit"
      form={FORM_ID}
      onClick={() => onIntent(intent)}
    />
  )
}

/** Icon tile + "N. title" + hint. */
export function SectionHeader({ sec }: { sec: SectionKey }) {
  const { t: s } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.sections',
  })
  const Icon = SECTION_ICON[sec]
  return (
    <header className="flex items-start gap-3 border-b px-5 py-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-(--tone-info-bg) text-(--tone-info)">
        <Icon aria-hidden className="size-5" />
      </span>
      <div>
        <h2 className="m-0 font-bold text-base">
          {SECTION_KEYS.indexOf(sec) + 1}. {s(`${sec}.title`)}
        </h2>
        <p className="m-0 text-muted-foreground text-sm">{s(`${sec}.hint`)}</p>
      </div>
    </header>
  )
}

/** "ສ່ວນກ່ອນ" just moves back; "ສ່ວນຕໍ່ໄປ" saves the section first. */
export function PrevNextRow({
  sec,
  canGoBack,
  busy,
  onSec,
  onIntent,
}: {
  sec: SectionKey
  canGoBack: boolean
  busy: boolean
  onSec: (sec: SectionKey) => void
  onIntent: OnIntent
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.editor',
  })
  const index = SECTION_KEYS.indexOf(sec)
  return (
    <div className="flex justify-between gap-2">
      <Button
        type="button"
        variant="outline"
        disabled={index === 0 || !canGoBack}
        onClick={() => onSec(SECTION_KEYS[index - 1])}
      >
        <ChevronLeft aria-hidden className="mr-1 size-4" />
        {k('prev')}
      </Button>
      <SaveButton
        intent="next"
        onIntent={onIntent}
        variant="outline"
        disabled={index === SECTION_KEYS.length - 1 || busy}
      >
        {k('next')}
        <ChevronRight aria-hidden className="ml-1 size-4" />
      </SaveButton>
    </div>
  )
}

/** Sticky bar: what is still missing, cancel, (register) save draft, and the primary save. */
export function SaveBar({
  missing,
  register,
  busy,
  onCancel,
  onIntent,
}: {
  missing: number
  register: boolean
  busy: boolean
  onCancel: () => void
  onIntent: OnIntent
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.projects.editor',
  })
  const status = missing
    ? k('stillMissing', { n: missing })
    : register
      ? k('readyReview')
      : k('allSet')
  return (
    <div className="sticky bottom-0 z-10 flex flex-wrap items-center gap-2 rounded-lg border bg-card px-4 py-3 shadow-sm lg:col-span-2">
      <span className="mr-auto flex items-center gap-2 text-sm">
        {missing ? (
          <AlertTriangle aria-hidden className="size-4 text-(--tone-warn)" />
        ) : (
          <CheckCircle2 aria-hidden className="size-4 text-(--tone-ok)" />
        )}
        {status}
      </span>
      <Button type="button" variant="ghost" onClick={onCancel}>
        {k('cancel')}
      </Button>
      {register && (
        <SaveButton
          intent="draft"
          onIntent={onIntent}
          variant="outline"
          disabled={busy}
        >
          {k('saveDraft')}
        </SaveButton>
      )}
      <SaveButton intent="finish" onIntent={onIntent} disabled={busy}>
        {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
        {register ? k('toReview') : k('saveChanges')}
      </SaveButton>
    </div>
  )
}
