export default function Loading() {
  return (
    <div role="status" aria-label="Ładowanie recenzji" className="animate-pulse space-y-6">
      {[1, 2, 3].map(key => <div key={key} className="h-32 rounded-xl bg-neutral-900" />)}
    </div>
  );
}