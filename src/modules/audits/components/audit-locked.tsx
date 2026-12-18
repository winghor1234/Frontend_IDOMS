import { Link } from '@tanstack/react-router'
import { Lock } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/shared/components/states/empty-state'
import { Button } from '@/shared/components/ui/button'

/** "ບົດບາດນີ້ເບິ່ງໄດ້ຢ່າງດຽວ" — shown instead of a form the role may not use. */
export function AuditLocked({ criteria }: { criteria?: boolean }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.audits.locked',
  })
  return (
    <div className="rounded-lg border bg-card">
      <EmptyState
        icon={<Lock className="size-6" />}
        title={k('title')}
        description={k(criteria ? 'criteria' : 'manage')}
        action={
          <Button asChild>
            <Link to={criteria ? '/audits/criteria' : '/audits/list'}>
              {k(criteria ? 'backCriteria' : 'back')}
            </Link>
          </Button>
        }
      />
    </div>
  )
}
