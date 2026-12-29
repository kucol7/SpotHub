export default function Loading() {
  return (
    <div role="status" aria-label="Ładowanie filmu" className="mx-auto max-w-7xl animate-pulse space-y-6 px-6 py-8 md:px-12">
      <div className="aspect-video rounded-xl bg-neutral-900" />
      <div className="h-8 w-1/2 rounded bg-neutral-900" />
    </div>
  );
}