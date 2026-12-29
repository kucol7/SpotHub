import { notFound, redirect } from "next/navigation";
import { getCachedClient, getCurrentUser } from "../../../lib/supabase/server";
import { getVideoRatings } from "../../../lib/public-data";
import PublicProfileHeader from "../../../components/PublicProfileHeader";
import PublicFavoritesSection from "../../../components/PublicFavoritesSection";
import type { FavoriteItem } from "../../../components/FavoritesSection";

export const instant = false;

type ProfilePageProps = {
  params: Promise<{ username: string }>;
};

type ProfileRow = {
  id: string;
  username: string | null;
  avatar_url: string | null;
  bio: string | null;
  created_at: string | null;
};

type FavoriteVideoRow = {
  id: string;
  season: number | null;
  episode: number | null;
  title: string | null;
  series_name: string | null;
  thumbnail_url: string | null;
  views_count: number | null;
};

type FavoriteRow = {
  position: number;
  videos: FavoriteVideoRow | FavoriteVideoRow[] | null;
};

function formatJoinDate(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("pl-PL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

async function loadFavorites(
  supabase: Awaited<ReturnType<typeof getCachedClient>>,
  userId: string,
): Promise<FavoriteItem[]> {
  const { data } = await supabase
    .from("user_favorites")
    .select("position, videos(id, season, episode, title, series_name, thumbnail_url, views_count)")
    .eq("user_id", userId)
    .in("position", [1, 2, 3])
    .order("position", { ascending: true });

  const favorites = ((data ?? []) as FavoriteRow[]).flatMap(({ position, videos }) => {
    const video = Array.isArray(videos) ? videos[0] : videos;
    return video ? [{ position, video }] : [];
  });
  if (!favorites.length) return [];

  const favoriteIds = favorites.map(({ video }) => video.id);
  const ratings = await getVideoRatings(favoriteIds).catch(() => null);
  return favorites.map(({ position, video }) => ({
    position,
    video: {
      id: video.id,
      season: video.season,
      episode: video.episode,
      title: video.title,
      seriesName: video.series_name,
      thumbnailUrl: video.thumbnail_url,
      viewsCount: video.views_count,
      rating: ratings?.get(video.id)?.average_rating ?? 0,
    },
  }));
}

export default async function PublicProfilePage({ params }: ProfilePageProps) {
  const { username: rawUsername } = await params;

  let username: string;
  try {
    username = decodeURIComponent(rawUsername);
  } catch {
    notFound();
  }

  const supabase = await getCachedClient();
  const [{ data, error }, user] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, username, avatar_url, bio, created_at")
      .eq("username", username)
      .maybeSingle(),
    getCurrentUser().catch(() => null),
  ]);

  const profile = (data ?? null) as ProfileRow | null;

  if (error || !profile) {
    notFound();
  }

  const targetUserId = profile.id;

  const currentUserId = user?.id ?? null;

  if (currentUserId && currentUserId === targetUserId) {
    redirect("/profile/me");
  }

  const [watched, following, followers, follow, favorites] = await Promise.allSettled([
    supabase
      .from("watched_history")
      .select("user_id", { count: "exact", head: true })
      .eq("user_id", targetUserId),
    supabase
      .from("follows")
      .select("follower_id", { count: "exact", head: true })
      .eq("follower_id", targetUserId),
    supabase
      .from("follows")
      .select("following_id", { count: "exact", head: true })
      .eq("following_id", targetUserId),
    currentUserId
      ? supabase
          .from("follows")
          .select("follower_id")
          .eq("follower_id", currentUserId)
          .eq("following_id", targetUserId)
          .maybeSingle()
      : null,
    loadFavorites(supabase, targetUserId),
  ]);
  const watchedCount = watched.status === "fulfilled" ? watched.value.count ?? 0 : 0;
  const followingCount = following.status === "fulfilled" ? following.value.count ?? 0 : 0;
  const followersCount = followers.status === "fulfilled" ? followers.value.count ?? 0 : 0;
  const favoriteItems = favorites.status === "fulfilled" ? favorites.value : [];
  const isFollowing = follow.status === "fulfilled" && Boolean(follow.value?.data);
  const joinDate = formatJoinDate(profile.created_at);

  return (
    <main className="mx-auto w-full max-w-[1600px] space-y-8 p-4 sm:p-6 lg:p-8">
      <PublicProfileHeader
        username={profile.username ?? "Użytkownik"}
        bio={profile.bio ?? null}
        avatarUrl={profile.avatar_url ?? null}
        joinDate={joinDate}
        watchedCount={watchedCount}
        followingCount={followingCount}
        followersCount={followersCount}
        currentUserId={currentUserId}
        targetUserId={targetUserId}
        initialIsFollowing={isFollowing}
      />

      <PublicFavoritesSection favorites={favoriteItems} />
    </main>
  );
}
