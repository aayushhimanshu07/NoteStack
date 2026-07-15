export function NoteCardSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-bg p-4 overflow-hidden">
      <div className="h-0.5 w-full animate-shimmer rounded mb-4 -mt-4 -mx-4 px-4" style={{ height: 3 }} />
      <div className="flex gap-4">
        <div className="w-14 h-16 sm:w-16 sm:h-[4.5rem] rounded-lg animate-shimmer shrink-0" />
        <div className="flex-1 space-y-2.5 py-0.5">
          <div className="flex gap-2">
            <div className="h-5 w-16 rounded-full animate-shimmer" />
            <div className="h-5 w-12 rounded-full animate-shimmer" />
          </div>
          <div className="h-4 animate-shimmer rounded w-3/4" />
          <div className="h-3 animate-shimmer rounded w-1/2" />
          <div className="h-3 animate-shimmer rounded w-2/3" />
          <div className="flex justify-between pt-2">
            <div className="h-3 w-12 animate-shimmer rounded" />
            <div className="h-7 w-20 animate-shimmer rounded-full" />
          </div>
        </div>
      </div>
      <div className="mt-3 h-1 animate-shimmer rounded-full" />
    </div>
  )
}

export function NoteCardSkeletonGrid({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <NoteCardSkeleton key={i} />
      ))}
    </div>
  )
}

export function FeedCardSkeleton() {
  return (
    <div className="py-5 border-b border-border pl-4 relative">
      <div className="absolute left-0 top-5 bottom-5 w-1 rounded-full animate-shimmer" />
      <div className="space-y-3">
        <div className="h-5 animate-shimmer rounded w-4/5" />
        <div className="h-3 animate-shimmer rounded w-1/2" />
        <div className="flex gap-3">
          <div className="h-3 w-20 animate-shimmer rounded" />
          <div className="h-3 w-24 animate-shimmer rounded" />
        </div>
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full animate-shimmer" />
            <div className="h-3 w-20 animate-shimmer rounded" />
          </div>
          <div className="flex gap-2">
            <div className="h-8 w-16 animate-shimmer rounded-lg" />
            <div className="h-8 w-24 animate-shimmer rounded-full" />
          </div>
        </div>
      </div>
    </div>
  )
}

export function FeedSkeletonList({ count = 4 }) {
  return (
    <div>
      {Array.from({ length: count }).map((_, i) => (
        <FeedCardSkeleton key={i} />
      ))}
    </div>
  )
}
