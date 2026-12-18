import { Link } from '@tanstack/react-router'
import { Lock } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/shared/components/states/empty-state'
import { Button } from '@/shared/components/ui/button'

/** "ບົດບາດນີ້ເບິ່ງໄດ້ຢ່າງດຽວ" — shown instead of the form to a role that may not record. */
export function ComplaintLocked() {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints.locked',
  })
  return (
    <div className="rounded-lg border bg-card">
      <EmptyState
        icon={<Lock className="size-6" />}
        title={k('title')}
        description={k('text')}
        action={
          <Button asChild>
            <Link to="/complaints/list">{k('back')}</Link>
          </Button>
        }
      />
    </div>
  )
}
