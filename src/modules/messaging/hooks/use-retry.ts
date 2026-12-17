import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { errorText } from '@/modules/common/api/errors'
import { useRetryMessages } from '../api/queries'
import { needsNewAddress } from '../model/messaging.rules'
import type { Message } from '../model/types'

/** "ສົ່ງໃໝ່": a message without a usable address opens "ແກ້ຜູ້ຮັບ" instead. */
export function useRetry() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.messaging.detail',
  })
  const retry = useRetryMessages()
  const [fixing, setFixing] = useState<Message | null>(null)

  async function send(ids: string[]) {
    try {
      const r = await retry.mutateAsync(ids)
      if (r.queued) toast.success(k('retried', { count: r.queued }))
      else toast.warning(k('retryNone'))
    } catch (e) {
      toast.error(errorText(e, t('modules.common.loadError')))
    }
  }

  const one = (m: Message) =>
    needsNewAddress(m.error_code) ? setFixing(m) : send([m.id])

  return {
    one,
    many: send,
    busy: retry.isPending,
    fixing,
    fix: setFixing,
    closeFix: () => setFixing(null),
  }
}
