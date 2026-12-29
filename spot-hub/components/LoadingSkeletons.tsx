import type { ReactNode } from "react";

function Block({ className }: { className: string }) {
  return <div aria-hidden="true" className={`motion-safe:animate-pulse ${className}`} />;
}

function Bar({ width = "w-1/2", height = "h-4" }: { width?: string; height?: string }) {
  return <Block className={`rounded bg-sh-panel ${width} ${height}`} />;
}

function Page({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-sh-page">
      <div aria-hidden="true" className="h-[73px] border-b border-sh-line" />
      {children}
    </div>
  );
}

function Heading() {
  return <Bar height="h-10 md:h-12" width="w-3/5 max-w-sm" />;
}

function Frame() {
  return <Block className="aspect-video w-full rounded-lg bg-sh-card" />;
}

function Meta() {
  return (
    <div className="mt-1 flex min-h-10 items-center justify-between">
      <Bar width="w-28" />
      <Bar width="w-16" />
    </div>
  );
}

function Description() {
  return (
    <div className="grid max-w-xl gap-3 py-1">
      <Bar width="w-full" />
      <Bar width="w-4/5" />
    </div>
  );
}

function Rows({ episode = false }: { episode?: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      {[1, 2, 3].map(key => (
        <div key={key} className="py-4">
          <div className="grid gap-4 md:grid-cols-[20rem_minmax(0,1fr)]">
            <div className="self-start"><Frame /></div>
            <div>
              <Bar height="h-8" />
              {!episode && <div className="mt-1"><Bar width="w-1/3" /></div>}
              <div className="mt-3"><Description /></div>
            </div>
          </div>
          <div className="md:w-80"><Meta /></div>
        </div>
      ))}
    </div>
  );
}

function Series({ episode = false }: { episode?: boolean }) {
  return (
    <div>
      <div className="mb-4 border-l-4 border-sh-line pl-3"><Bar width="w-1/3" height="h-8" /></div>
      <Rows episode={episode} />
    </div>
  );
}

export function VideoListSkeleton() {
  return (
    <div role="status" aria-label="Ładowanie filmów" className="space-y-8">
      <Series />
      <div className="grid grid-cols-2 items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <div className="col-span-2 justify-self-center sm:col-span-1 sm:col-start-2"><Bar width="w-24" height="h-5" /></div>
        <div className="justify-self-end sm:col-start-1 sm:row-start-1"><Bar width="w-28" height="h-10" /></div>
        <div className="sm:col-start-3 sm:row-start-1"><Bar width="w-28" height="h-10" /></div>
      </div>
    </div>
  );
}

function LibraryPage({ category }: { category: boolean }) {
  return (
    <Page>
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <div>
          <Heading />
          {category && <div className="mt-2 max-w-2xl"><Bar width="w-4/5" height="h-7" /></div>}
        </div>
        {category ? <div role="status" aria-label="Ładowanie filmów"><Series episode /></div> : <VideoListSkeleton />}
      </div>
    </Page>
  );
}

export function AllSkeleton() {
  return <LibraryPage category={false} />;
}

export function CatalogSkeleton() {
  return <LibraryPage category />;
}

function Card({ series = true }: { series?: boolean }) {
  return (
    <div className="min-w-0">
      <Frame />
      <div className="mt-3"><Bar width="w-3/4" height="h-6" /></div>
      {series && <div className="mt-1"><Bar /></div>}
      <Meta />
    </div>
  );
}

function Review() {
  return (
    <div className="border-t border-sh-line py-4">
      <Bar height="h-6" />
      <div className="mt-2"><Bar width="w-28" height="h-5" /></div>
      <div className="mt-2"><Description /></div>
      <div className="mt-3"><Meta /></div>
    </div>
  );
}

export function WatchSkeleton() {
  return (
    <Page>
      <div role="status" aria-label="Ładowanie filmu" className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-8 sm:px-6 md:px-12 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <Bar height="h-7" />
          <Block className="mt-3 aspect-video w-full rounded-xl bg-sh-card" />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <Bar height="h-8 sm:h-9" />
            <Bar width="w-48" height="h-5" />
          </div>
          <div className="mt-4 flex gap-2">
            {[1, 2, 3, 4].map(key => <Block key={key} className="size-10 rounded-lg bg-sh-card" />)}
          </div>
          <div className="mt-6"><Description /></div>
        </div>
        <div className="min-w-0">
          <Bar height="h-7" />
          <div className="mt-3"><Card series={false} /></div>
          <div className="my-8 border-t border-sh-line" />
          <Bar height="h-7" />
          <div className="mt-4"><Review /></div>
        </div>
      </div>
    </Page>
  );
}

function Profile({ isPublic }: { isPublic: boolean }) {
  const shell = isPublic ? "w-full max-w-[1600px] p-4 sm:p-6 lg:p-8" : "max-w-[1536px]";
  return (
    <div role="status" aria-label="Ładowanie profilu" className={`mx-auto space-y-8 ${shell}`}>
      <div className="flex flex-wrap items-center gap-4">
        <Block className="size-20 shrink-0 rounded-full bg-sh-panel sm:size-32" />
        <div className="min-w-0 grow basis-48 sm:basis-72">
          <Bar height="h-8 sm:h-9" width="w-1/3" />
          <div className="mt-2 max-w-xl"><Bar width="w-3/4" height="h-6" /></div>
        </div>
        <Bar width="w-28" height="h-11" />
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[1, 2, 3, 4].map(key => (
          <div key={key} className="grid justify-items-center gap-1 rounded-xl border border-sh-line bg-sh-card p-3 sm:p-4">
            <Bar width="w-2/5" height="h-8 md:h-9" />
            <Bar width="w-3/4" height="h-5" />
          </div>
        ))}
      </div>
      <div>
        <div className="mb-4 border-l-4 border-sh-line pl-4"><Bar width="w-32" height="h-7" /></div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[1, 2, 3].map(key => <Card key={key} />)}
        </div>
      </div>
    </div>
  );
}

export function MyProfileSkeleton() {
  return <Profile isPublic={false} />;
}

export function PublicProfileSkeleton() {
  return <Profile isPublic />;
}

function Dashboard({ kind }: { kind: "catalog" | "watchlist" | "reviews" }) {
  const reviews = kind === "reviews";
  return (
    <div role="status" aria-label={reviews ? "Ładowanie recenzji" : "Ładowanie filmów"} className={kind === "watchlist" ? "max-w-7xl" : undefined}>
      <div className={`flex flex-wrap items-center ${reviews ? "gap-3" : "justify-between gap-4"}`}>
        <Heading />
        {reviews ? <Bar width="w-8" /> : <Bar width="w-32" height="h-10" />}
      </div>
      {kind === "watchlist" ? <div className="mt-8"><Rows episode /></div> : (
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(key => reviews ? <Review key={key} /> : (
            <div key={key}>
              <div className="mb-1 flex h-10 items-center justify-between"><Bar width="w-24" /><Bar width="w-10" height="h-10" /></div>
              <Card />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProfileCatalogSkeleton() {
  return <Dashboard kind="catalog" />;
}

export function WatchlistSkeleton() {
  return <Dashboard kind="watchlist" />;
}

export function ReviewsSkeleton() {
  return <Dashboard kind="reviews" />;
}

function GameSidebar() {
  return (
    <div aria-hidden="true" className="divide-y divide-sh-line border-t border-sh-line bg-sh-card lg:w-80 lg:shrink-0 lg:border-t-0 lg:border-r">
      <div className="p-4">
        <Bar height="h-7" />
        <div className="mt-4 grid grid-cols-2 gap-3">
          {[1, 2].map(key => <Block key={key} className="h-[74px] rounded-xl border border-sh-line bg-sh-panel" />)}
        </div>
      </div>
      {[1, 2].map(key => (
        <div key={key} className="space-y-3 p-4">
          <Bar height="h-7" width="w-2/3" />
          <div className="space-y-1">
            {[1, 2].map(row => <Block key={row} className="h-10 rounded-lg bg-sh-panel" />)}
          </div>
          <Block className="h-10 rounded-lg border border-sh-line bg-sh-panel" />
        </div>
      ))}
    </div>
  );
}

function SpotleBoard() {
  return (
    <>
      <div className="min-h-10" />
      <div className="grid w-full max-w-[clamp(240px,83dvh_-_352px,336px)] shrink-0 grid-cols-5 gap-2">
        {Array.from({ length: 30 }, (_, key) => <Block key={key} className="aspect-square rounded-lg border border-sh-line bg-sh-card" />)}
      </div>
      <div className="mt-3 w-full max-w-[508px] space-y-2">
        <Block className="mx-auto h-8 w-9/10 rounded-lg bg-sh-panel" />
        {[1, 2, 3].map(key => <Block key={key} className={`mx-auto h-[clamp(40px,6dvh,52px)] rounded-lg bg-sh-panel ${key === 2 ? "w-9/10" : "w-full"}`} />)}
      </div>
    </>
  );
}

function PytongBoard() {
  return (
    <>
      <Block className="aspect-square w-full max-w-[clamp(240px,calc(100dvh-390px),560px)] rounded-2xl border border-sh-line bg-sh-card md:max-w-[clamp(240px,calc(100dvh-290px),560px)]" />
      <div className="grid w-full max-w-[408px] grid-cols-4 gap-2">
        {[1, 2, 3, 4].map(key => (
          <div key={key} className="grid gap-2 rounded-xl border border-sh-line bg-sh-card px-1 py-2">
            <Block className="aspect-[2/1] rounded bg-sh-panel" />
            <Bar width="mx-auto w-2/3" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-1 md:hidden">
        <Block className="col-start-2 h-10 w-14 rounded-lg bg-sh-panel" />
        <Block className="col-span-3 h-10 rounded-lg bg-sh-panel" />
      </div>
    </>
  );
}

export function GameSkeleton({ game }: { game: "spotle" | "pytong" }) {
  const spotle = game === "spotle";
  return (
    <>
      <GameSidebar />
      <div role="status" aria-label="Ładowanie gry" className={`flex min-w-0 flex-1 flex-col items-center justify-center px-2 ${spotle ? "gap-2 py-4" : "gap-5 py-5"}`}>
        <div className="flex w-full max-w-[408px] items-center justify-between">
          <Block className="size-10 rounded-lg bg-sh-card" />
          <div className="grid justify-items-center gap-1">
            <Bar width="w-16" />
            <Bar width="w-36" height="h-10 md:h-12" />
          </div>
          <Block className="size-10 rounded-lg bg-sh-card" />
        </div>
        {spotle ? <SpotleBoard /> : <PytongBoard />}
      </div>
    </>
  );
}
