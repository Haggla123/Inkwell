export function PostSkeleton() {
  return (
    <div className="py-5" style={{ borderBottom: '1px solid var(--border)' }}>
      <div className="flex items-center gap-2 mb-3">
        <div className="skeleton w-6 h-6 rounded-md" />
        <div className="skeleton h-3 w-20" />
      </div>
      <div className="flex gap-5">
        <div className="flex-1 space-y-2">
          <div className="skeleton h-5 w-3/4" />
          <div className="skeleton h-3.5 w-full" />
          <div className="skeleton h-3.5 w-2/3" />
          <div className="flex gap-2 pt-1">
            <div className="skeleton h-4 w-14 rounded-md" />
            <div className="skeleton h-4 w-10" />
          </div>
        </div>
        <div className="skeleton hidden sm:block w-24 h-16 rounded-lg shrink-0" />
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className="skeleton w-20 h-20 rounded-2xl" />
        <div className="space-y-2 flex-1">
          <div className="skeleton h-6 w-40" />
          <div className="skeleton h-4 w-64" />
        </div>
      </div>
      <div className="skeleton h-4 w-full" />
      <div className="skeleton h-4 w-3/4" />
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="card space-y-3">
      <div className="skeleton h-4 w-3/4" />
      <div className="skeleton h-3 w-full" />
      <div className="skeleton h-3 w-2/3" />
    </div>
  );
}
