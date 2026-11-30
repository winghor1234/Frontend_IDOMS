import { Copy, IdCard, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { ApiError } from '@/core/api/api-error'
import { formatDateTime } from '@/core/utils/date'
import {
  useGenerateMemberBadgeMutation,
  useRegenerateMemberBadgeMutation,
} from '@/modules/platform/users/api/mutations'
import { useMemberBadgeQuery } from '@/modules/platform/users/api/queries'
import type { PlatformMember } from '@/modules/platform/users/api/types'
import { BarcodeExportButton } from '@/shared/barcode/components/BarcodeExportButton'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { userLabel } from '@/shared/lib/user-label'

import { STAFF_BADGE_SPEC } from '../model/spec'
import { toStaffBarcodeLabelData } from '../model/staff-label'
import { BadgeQrImage } from './BadgeQrImage'

/**
 * Owner/Admin view of a member's staff badge: a barcode + QR scan credential
 * usable to clock in — identification, never authentication. Status, then
 * generate/regenerate.
 */
export function BadgeCard({
  orgId,
  member,
}: {
  orgId: string | undefined
  member: PlatformMember
}) {
  const { t } = useTranslation()
  const { data: badge, isLoading } = useMemberBadgeQuery(orgId, member.id)
  const generate = useGenerateMemberBadgeMutation(orgId)
  const regenerate = useRegenerateMemberBadgeMutation(orgId)
  const [regenerateOpen, setRegenerateOpen] = useState(false)

  const memberLabel = userLabel(member)

  function mapError(e: unknown): string {
    if (ApiError.isApiError(e)) return e.errorDetail
    return t('users.detail.badge.genericError')
  }

  async function onGenerate() {
    try {
      await generate.mutateAsync({ userId: member.id, expiry_mode: 'NONE' })
      toast.success(t('users.detail.badge.generatedToast'))
    } catch (e) {
      toast.error(mapError(e))
    }
  }

  async function onRegenerate() {
    try {
      await regenerate.mutateAsync(member.id)
      toast.success(t('users.detail.badge.regeneratedToast'))
    } catch (e) {
      toast.error(mapError(e))
    } finally {
      setRegenerateOpen(false)
    }
  }

  async function onCopyBarcode() {
    if (!badge?.barcode) return
    try {
      await navigator.clipboard.writeText(badge.barcode)
      toast.success(t('users.detail.badge.copiedToast'))
    } catch (e) {
      toast.error(mapError(e))
    }
  }

  const label = toStaffBarcodeLabelData({
    ...member,
    barcode: badge?.barcode ?? member.barcode,
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <IdCard className="h-4 w-4" />
          {t('users.detail.badge.title')}
        </CardTitle>
        <CardDescription>{t('users.detail.badge.description')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">
            {t('users.detail.badge.loading')}
          </p>
        ) : !badge ? (
          <>
            <Badge variant="outline" className="text-muted-foreground">
              {t('users.detail.badge.noBadge')}
            </Badge>
            <p className="text-xs text-muted-foreground">
              {t('users.detail.badge.noBadgeHint')}
            </p>
            <Button
              variant="outline"
              size="sm"
              disabled={generate.isPending}
              onClick={onGenerate}
            >
              {generate.isPending
                ? t('users.detail.badge.generating')
                : t('users.detail.badge.generate')}
            </Button>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2">
              {badge.is_expired ? (
                <Badge variant="destructive">
                  {t('users.detail.badge.expired')}
                </Badge>
              ) : (
                <Badge variant="success">
                  {t('users.detail.badge.active')}
                </Badge>
              )}
              <span className="text-xs text-muted-foreground">
                {badge.expires_at
                  ? t('users.detail.badge.expiresOn', {
                      when: formatDateTime(badge.expires_at),
                    })
                  : t('users.detail.badge.neverExpires')}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="size-20 shrink-0">
                <BadgeQrImage payload={badge.qr_payload} />
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-xs text-muted-foreground">
                  {t('users.detail.badge.barcodeLabel')}
                </p>
                <div className="flex items-center gap-1">
                  <code className="truncate font-mono text-sm">
                    {badge.barcode}
                  </code>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-6 shrink-0"
                    onClick={() => void onCopyBarcode()}
                    title={t('users.detail.badge.copyBarcode')}
                  >
                    <Copy className="size-3.5" />
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <BarcodeExportButton label={label} spec={STAFF_BADGE_SPEC} />
              <Button
                variant="outline"
                size="sm"
                disabled={regenerate.isPending}
                onClick={() => setRegenerateOpen(true)}
              >
                <RotateCcw className="mr-2 h-3.5 w-3.5" />
                {t('users.detail.badge.regenerate')}
              </Button>
            </div>
          </>
        )}
      </CardContent>

      <AlertDialog open={regenerateOpen} onOpenChange={setRegenerateOpen}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('users.detail.badge.regenerateConfirmTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('users.detail.badge.regenerateConfirmDescription', {
                name: memberLabel,
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              disabled={regenerate.isPending}
              onClick={() => void onRegenerate()}
            >
              {regenerate.isPending
                ? t('users.detail.badge.regenerating')
                : t('users.detail.badge.regenerate')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
