import { Skeleton } from '@/shared/components/ui/skeleton'

export function MemberDetailSkeleton() {
  return (
    <div className="fade-in-0 animate-in space-y-6 duration-300">
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-9 w-20 rounded-md" />
      </div>

      <Skeleton className="h-36 w-full rounded-2xl" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,420px)]">
        <div className="space-y-6">
          <Skeleton className="min-h-[260px] w-full rounded-xl" />
          <Skeleton className="min-h-[160px] w-full rounded-xl" />
        </div>
        <div className="space-y-6">
          <Skeleton className="min-h-[180px] w-full rounded-xl" />
          <Skeleton className="min-h-[140px] w-full rounded-xl" />
          <Skeleton className="min-h-[220px] w-full rounded-xl" />
        </div>
      </div>
    </div>
  )
}
