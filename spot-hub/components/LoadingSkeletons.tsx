export function VideoListSkeleton() {
  return (
    <div role="status" aria-label="Ładowanie filmów" className="animate-pulse space-y-6">
      {[1, 2, 3].map(key => (
        <div key={key} className="flex flex-col gap-6 p-4 md:flex-row">
          <div className="aspect-video w-full rounded-xl bg-neutral-900 md:w-80" />
          <div className="h-7 w-1/3 rounded bg-neutral-900" />
        </div>
      ))}
    </div>
  );
}

export function CatalogSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-12 md:px-12">
      <div className="mb-12 h-12 w-1/3 animate-pulse rounded bg-neutral-900" />
      <VideoListSkeleton />
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div role="status" aria-label="Ładowanie profilu" className="mx-auto w-full max-w-7xl animate-pulse space-y-6 px-6 py-8 md:px-12">
      <div className="size-24 rounded-full bg-neutral-900" />
      <div className="h-40 rounded-xl bg-neutral-900" />
    </div>
  );
}

export function GameSkeleton() {
  return <div role="status" aria-label="Ładowanie gry" className="m-auto aspect-square w-11/12 max-w-md animate-pulse rounded-xl bg-zinc-900" />;
}