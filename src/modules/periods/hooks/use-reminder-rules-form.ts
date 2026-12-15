import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import {
  useReminderSettings,
  useSaveReminderRules,
} from '@/modules/reminders/api/queries'
import {
  sameRules,
  silentRules,
} from '@/modules/reminders/model/settings.rules'
import type { ReminderRule, RuleOffset } from '@/modules/reminders/model/types'

/** Edit copy of the department's reminder points (design `Per_Reminders`). */
export function useReminderRulesForm() {
  const { t } = useTranslation()
  const settings = useReminderSettings()
  const save = useSaveReminderRules()
  const saved = settings.data?.rules
  const [rules, setRules] = useState<ReminderRule[]>([])
  const [focus, setFocus] = useState<RuleOffset>(15)

  useEffect(() => {
    if (saved) setRules(saved)
  }, [saved])

  const update = (offset: RuleOffset, patch: Partial<ReminderRule>) =>
    setRules((cur) =>
      cur.map((r) => (r.offset_days === offset ? { ...r, ...patch } : r))
    )

  const submit = () =>
    save.mutate(rules, {
      onSuccess: () => toast.success(t('modules.periods.reminders.saved')),
      onError: (e) => toast.error(errorText(e, t('modules.common.loadError'))),
    })

  return {
    settings,
    rules,
    update,
    focus,
    setFocus,
    silent: silentRules(rules),
    dirty: Boolean(saved) && !sameRules(rules, saved ?? []),
    reset: () => saved && setRules(saved),
    submit,
    saving: save.isPending,
  }
}

export type ReminderRulesForm = ReturnType<typeof useReminderRulesForm>
