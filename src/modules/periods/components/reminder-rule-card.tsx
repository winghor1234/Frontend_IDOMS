import { Eye, Mail, MessageSquare } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/core/utils/cn'
import { SimpleSelect } from '@/modules/common/components/field'
import {
  pointLabel,
  toggleChannel,
} from '@/modules/reminders/model/settings.rules'
import {
  type ReminderRule,
  type ReminderSettings,
  RULE_CHANNELS,
  type TemplateCode,
} from '@/modules/reminders/model/types'
import { Button } from '@/shared/components/ui/button'
import { Switch } from '@/shared/components/ui/switch'

const CHANNEL_ICON = { SMS: MessageSquare, EMAIL: Mail }

/** One reminder point: on/off, SMS / Email, the wording and "ເບິ່ງຕົວຢ່າງ". */
export function ReminderRuleCard({
  rule,
  templates,
  readOnly,
  focused,
  onChange,
  onPreview,
}: {
  rule: ReminderRule
  templates: ReminderSettings['templates']
  readOnly: boolean
  focused: boolean
  onChange: (patch: Partial<ReminderRule>) => void
  onPreview: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.periods.reminders',
  })
  const point = pointLabel(rule.offset_days)
  const silent = rule.is_active && rule.channels.length === 0
  return (
    <div
      className={cn(
        'space-y-3 rounded-lg border bg-card p-4',
        focused && 'border-primary',
        !rule.is_active && 'opacity-70'
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <Switch
          checked={rule.is_active}
          disabled={readOnly}
          aria-label={k(point.key, { count: point.count })}
          onCheckedChange={(on) => onChange({ is_active: on })}
        />
        <div className="mr-auto">
          <strong className="block">
            {k(point.key, { count: point.count })}
          </strong>
          <small className="text-muted-foreground">
            {k(rule.offset_days > 0 ? 'beforeHint' : 'afterHint')}
          </small>
        </div>
        <Button variant="ghost" size="sm" onClick={onPreview}>
          <Eye className="mr-1.5 size-4" />
          {k('preview')}
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {RULE_CHANNELS.map((c) => {
          const Icon = CHANNEL_ICON[c]
          const on = rule.channels.includes(c)
          return (
            <Button
              key={c}
              type="button"
              size="sm"
              variant={on ? 'default' : 'outline'}
              aria-pressed={on}
              disabled={readOnly}
              onClick={() =>
                onChange({ channels: toggleChannel(rule.channels, c) })
              }
            >
              <Icon className="mr-1.5 size-4" />
              {k(`channel.${c}`)}
            </Button>
          )
        })}
        <div className="ml-auto w-56">
          {readOnly ? (
            <span className="text-sm">
              {templates.find((x) => x.code === rule.template_code)?.name}
            </span>
          ) : (
            <SimpleSelect<TemplateCode>
              value={rule.template_code}
              onChange={(v) => onChange({ template_code: v })}
              options={templates.map((x) => ({ value: x.code, label: x.name }))}
            />
          )}
        </div>
      </div>
      {silent && (
        <small className="block text-(--tone-bad)">{k('noChannel')}</small>
      )}
    </div>
  )
}
