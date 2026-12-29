import { redirect } from "next/navigation";
import { getCachedClient, getCurrentUser } from "../../../../lib/supabase/server";
import { getVideoRatings } from "../../../../lib/public-data";
import ProfileHeader, {
  type ProfileStat,
} from "../../../../components/ProfileHeader";
import FavoritesSection, {
  type FavoriteItem,
} from "../../../../components/FavoritesSection";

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

type Profile = {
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

export default async function ProfilePage() {
  const [supabase, user] = await Promise.all([
    getCachedClient(),
    getCurrentUser(),
  ]);

  if (!user) {
    redirect("/login");
  }

  const [profileResult, watched, following, followers, favorites] = await Promise.allSettled([
    supabase
      .from("profiles")
      .select("username, avatar_url, bio, created_at")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("watched_history")
      .select("user_id", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("follows")
      .select("follower_id", { count: "exact", head: true })
      .eq("follower_id", user.id),
    supabase
      .from("follows")
      .select("following_id", { count: "exact", head: true })
      .eq("following_id", user.id),
    loadFavorites(supabase, user.id),
  ]);
  const profile: Profile | null = profileResult.status === "fulfilled" ? profileResult.value.data : null;
  const username = profile?.username || (
    typeof user.user_metadata?.username === "string" && user.user_metadata.username
      ? user.user_metadata.username
      : (user.email ?? "Użytkownik")
  );
  const avatarUrl = profile?.avatar_url ?? null;
  const bio = profile?.bio ?? null;
  const createdAt = profile?.created_at || user.created_at;
  const watchedCount = watched.status === "fulfilled" ? watched.value.count ?? 0 : 0;
  const followingCount = following.status === "fulfilled" ? following.value.count ?? 0 : 0;
  const followersCount = followers.status === "fulfilled" ? followers.value.count ?? 0 : 0;
  const favoriteItems = favorites.status === "fulfilled" ? favorites.value : [];
  const joinDate = formatJoinDate(createdAt);

  const stats: ProfileStat[] = [
    { label: "Obejrzane filmy", value: String(watchedCount) },
    { label: "Obserwowani", value: String(followingCount) },
    { label: "Obserwujący", value: String(followersCount) },
    { label: "Data dołączenia", value: joinDate },
  ];

  return (
    <div className="mx-auto max-w-[1536px] space-y-8">
      <ProfileHeader
        username={username}
        bio={bio}
        avatarUrl={avatarUrl}
        stats={stats}
      />
      <FavoritesSection
        userId={user.id}
        initialFavorites={favoriteItems}
        key={user.id}
      />
    </div>
  );
}
