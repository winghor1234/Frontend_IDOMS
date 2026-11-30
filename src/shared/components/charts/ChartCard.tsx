import type { ReactNode } from 'react'

import { EmptyState } from '@/shared/components/states/empty-state'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Skeleton } from '@/shared/components/ui/skeleton'

interface ChartCardProps {
  title: string
  description: string
  /** Rendered instead of the chart when there is nothing to plot. */
  emptyTitle: string
  isLoading?: boolean
  isEmpty: boolean
  children: ReactNode
}

/**
 * Card chrome + the three states every chart needs.
 *
 * A chart that renders bare axes while loading AND when the period has no data makes "still
 * fetching" and "nothing happened" look identical — and both look like a broken chart. Promoted
 * from the reports module (as `OverviewChartCard`) so any module with a chart can reuse it
 * without reaching into another feature's internals.
 */
export function ChartCard({
  title,
  description,
  emptyTitle,
  isLoading,
  isEmpty,
  children,
}: ChartCardProps) {
  return (
    <Card className="border-border/80">
      <CardHeader className="space-y-1 border-b border-border/80 pb-4">
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        {isLoading ? (
          <Skeleton className="h-[280px] w-full" />
        ) : isEmpty ? (
          <div className="flex h-[280px] items-center justify-center">
            <EmptyState title={emptyTitle} />
          </div>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  )
}
