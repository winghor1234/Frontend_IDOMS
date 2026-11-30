import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import type { OrgLanguage } from '@/core/types/auth'
import { cn } from '@/core/utils/cn'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Flag } from '@/shared/components/ui/flag'
import { Label } from '@/shared/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { Switch } from '@/shared/components/ui/switch'

interface Props {
  language: OrgLanguage
  /** The org's authoring language — it can be neither disabled nor deleted. */
  isBase: boolean
  /** Languages that ship an interface bundle, for the fallback picker. */
  uiOptions: OrgLanguage[]
  /**
   * True when this is the only interface language still on. An empty language switcher would
   * leave the app with no chrome to render, so the server refuses it — disabling the switch
   * says so before the round trip instead of surfacing a 422.
   */
  isOnlyUiLanguage: boolean
  busy: boolean
  isFirst: boolean
  isLast: boolean
  onToggle: (enabled: boolean) => void
  onToggleUi: (ui_enabled: boolean) => void
  onFallbackChange: (code: string) => void
  onMove: (direction: -1 | 1) => void
  onDelete: () => void
}

/**
 * One language in Settings ▸ Language.
 *
 * Mirrors the Translations card an owner already knows from the content forms: endonym first
 * and large, because a Lao owner looks for ລາວ rather than "Lao", with the English name and the
 * code underneath for anyone who cannot read the script.
 *
 * TWO SWITCHES, AND THEY ANSWER DIFFERENT QUESTIONS. Interface is "may someone run the app in
 * this language"; Content is "may the menu be written in it". They are genuinely independent —
 * English chrome over a Lao-only menu is an ordinary configuration — so both carry a visible
 * label. Two bare switches side by side would be a coin flip.
 *
 * The languages the backend marks built in (`has_ui_bundle`) have no delete button. They are
 * available to every organization whether or not a row exists for them, so "delete" would
 * promise something it cannot do; switching both off is the way to hide one.
 */
export function LanguageCard({
  language,
  isBase,
  uiOptions,
  isOnlyUiLanguage,
  busy,
  isFirst,
  isLast,
  onToggle,
  onToggleUi,
  onFallbackChange,
  onMove,
  onDelete,
}: Props) {
  const { t } = useTranslation()
  // Dimmed only when BOTH switches are off. A language that is still someone's interface is
  // not "off", even with no content written in it yet.
  const off = !language.enabled && !language.ui_enabled
  // The app ships strings for it, so it is always available and cannot be removed.
  const builtIn = language.has_ui_bundle

  return (
    <div
      className={cn(
        'flex flex-col gap-4 rounded-lg border p-4 transition-colors sm:flex-row sm:items-center',
        off && 'bg-muted/40'
      )}
    >
      {/* Reordering. Buttons rather than drag: this list is five to eight rows, and a
          keyboard-reachable control beats a pointer gesture at that size. */}
      <div className="flex shrink-0 flex-row gap-1 sm:flex-col">
        <Button
          variant="ghost"
          size="icon"
          className="size-6"
          disabled={busy || isFirst}
          onClick={() => onMove(-1)}
          aria-label={t('languages.moveUp', 'Move up')}
        >
          <ArrowUp className="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-6"
          disabled={busy || isLast}
          onClick={() => onMove(1)}
          aria-label={t('languages.moveDown', 'Move down')}
        >
          <ArrowDown className="size-3.5" />
        </Button>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {/* Fades with the row when the language is off, so the card reads as one unit. */}
          <Flag
            src={language.flag_url}
            code={language.flag_code}
            className={cn('h-4 w-6', off && 'opacity-50')}
          />
          <span
            className={cn(
              'truncate text-base font-medium',
              off && 'text-muted-foreground'
            )}
            // The endonym is not in the page's language, so screen readers and font
            // fallback both need to be told which language it actually is.
            lang={language.code}
            dir={language.direction}
          >
            {language.native_name}
          </span>
          {isBase && (
            <Badge
              variant="secondary"
              className="px-1.5 py-0 text-[10px] font-medium"
            >
              {t('translations.base', 'Base')}
            </Badge>
          )}
          {off && (
            <Badge
              variant="outline"
              className="px-1.5 py-0 text-[10px] font-medium"
            >
              {t('languages.disabled', 'Disabled')}
            </Badge>
          )}
          {!builtIn && (
            <Badge
              variant="outline"
              className="px-1.5 py-0 text-[10px] font-medium text-muted-foreground"
            >
              {t('languages.contentOnly', 'Content only')}
            </Badge>
          )}
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {language.english_name} · {language.code}
        </p>

        {/* Only a language with no interface bundle of its own can fall back. For the five
            that ship one, this control would be a field that silently does nothing. */}
        {!language.has_ui_bundle && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Label
              htmlFor={`fallback-${language.code}`}
              className="text-xs text-muted-foreground"
            >
              {t('languages.interfaceIn', 'Show the app in')}
            </Label>
            <Select
              value={language.ui_fallback_code}
              onValueChange={onFallbackChange}
              disabled={busy}
            >
              <SelectTrigger
                id={`fallback-${language.code}`}
                className="h-8 w-40 min-w-0"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {uiOptions.map((o) => (
                  <SelectItem key={o.code} value={o.code}>
                    <span className="flex items-center gap-2">
                      <Flag
                        src={o.flag_url}
                        code={o.flag_code}
                        className="h-3 w-4.5"
                      />
                      <span lang={o.code}>{o.native_name}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-4 sm:gap-5">
        {/* Labelled, and stacked label-over-switch so the pair reads as two columns rather
            than one control with a stray extra. */}
        <div className="flex flex-col items-start gap-1.5 sm:items-center">
          <Label
            htmlFor={`ui-${language.code}`}
            className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground"
          >
            {t('languages.interface', 'Interface')}
          </Label>
          <Switch
            id={`ui-${language.code}`}
            checked={language.ui_enabled}
            // Three separate reasons this can be off-limits, and the title says which:
            // the app ships no strings for it, or it is the last one keeping the switcher
            // from being empty.
            disabled={
              busy || !builtIn || (language.ui_enabled && isOnlyUiLanguage)
            }
            onCheckedChange={onToggleUi}
            title={
              builtIn
                ? language.ui_enabled && isOnlyUiLanguage
                  ? t(
                      'languages.lastUiLanguage',
                      'The app needs at least one interface language. Turn another one on first.'
                    )
                  : undefined
                : t(
                    'languages.contentOnlyHint',
                    'The app is not translated into this language, so it cannot render the interface. It can still be a content language.'
                  )
            }
            aria-label={t('languages.interface', 'Interface')}
          />
        </div>

        <div className="flex flex-col items-start gap-1.5 sm:items-center">
          <Label
            htmlFor={`content-${language.code}`}
            className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground"
          >
            {t('languages.content', 'Content')}
          </Label>
          <Switch
            id={`content-${language.code}`}
            checked={language.enabled}
            // The base language is the column every other one falls back to, so there is
            // nothing coherent for "off" to mean.
            disabled={busy || isBase}
            onCheckedChange={onToggle}
            aria-label={t('languages.content', 'Content')}
          />
        </div>

        {/* Absent, not disabled, for the languages the app itself is translated into: they
            exist for every organization with or without a row, so a delete control would be
            offering something the server has no way to honour. */}
        {!builtIn && (
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-destructive"
            disabled={busy || isBase}
            onClick={onDelete}
            aria-label={t('common.delete', 'Delete')}
          >
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
