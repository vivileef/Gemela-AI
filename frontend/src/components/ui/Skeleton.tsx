import { cn } from '@/lib/utils';

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-lg bg-[var(--skeleton)]',
        className,
      )}
    />
  );
}

const cardShell =
  'rounded-[24px] border border-[var(--border)] bg-[var(--card-bg)] p-5 shadow-[var(--shadow-lg)]';

export function StatCardSkeleton() {
  return (
    <div className={cardShell}>
      <div className="flex items-start justify-between">
        <div className="flex-1 space-y-3">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-9 w-20" />
          <Skeleton className="h-3 w-24" />
        </div>
        <Skeleton className="h-11 w-11 rounded-xl" />
      </div>
    </div>
  );
}

export function ChartCardSkeleton() {
  return (
    <div className={cardShell}>
      <div className="mb-4 space-y-2">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-32" />
      </div>
      <Skeleton className="h-[220px] w-full rounded-xl" />
    </div>
  );
}
