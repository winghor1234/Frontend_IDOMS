import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { AuthShell } from '@/modules/platform/auth/components/auth-shell'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'

/**
 * Terminal state for a link-driven credential page: the token is missing, spent,
 * expired, or the account can't use it. There is nothing to submit, so the only
 * action offered is going back to sign in. `children` is an optional note shown above
 * that button.
 */
export function AuthStatusCard({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode
  title: string
  description: string
  children?: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <AuthShell>
      <Card className="w-full border-border/60 bg-background shadow-lg shadow-black/5">
        <CardHeader className="space-y-2 px-6 pt-7 pb-5 sm:px-8">
          <span className="icon-tile size-10 [&>svg]:size-5">{icon}</span>
          <CardTitle className="text-xl font-semibold tracking-tight">
            {title}
          </CardTitle>
          <CardDescription className="text-sm">{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 px-6 pb-6 sm:px-8">
          {children}
          <Button asChild variant="outline" className="h-11 w-full">
            <Link to="/login">
              <ArrowLeft className="size-4" />
              {t('authShared.backToLogin')}
            </Link>
          </Button>
        </CardContent>
      </Card>
    </AuthShell>
  )
}
