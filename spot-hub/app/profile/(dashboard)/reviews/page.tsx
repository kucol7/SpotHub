import { redirect } from "next/navigation";
import { getCachedClient, getCurrentUser } from "../../../../lib/supabase/server";
import MyReviewsSection, {
  type MyReviewItem,
} from "../../../../components/MyReviewsSection";

export const instant = false;

type MyReviewVideoRow = {
  id: string;
  title: string | null;
};

type MyReviewRow = {
  id: string;
  rating: number | null;
  content: string | null;
  created_at: string | null;
  video_id: string | null;
  videos: MyReviewVideoRow | MyReviewVideoRow[] | null;
};

function toRating(value: number | null | undefined): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, Math.min(5, value));
  }
  return 0;
}

export default async function ReviewsPage() {
  const [supabase, user] = await Promise.all([
    getCachedClient(),
    getCurrentUser(),
  ]);

  if (!user) {
    redirect("/login");
  }

  let items: MyReviewItem[] = [];

  try {
    const { data, error } = await supabase
      .from("reviews")
      .select(
        "id, rating, content, created_at, video_id, videos(id, title)",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      const rows = data as MyReviewRow[];
      const likes = new Map<string, number>();
      if (rows.length) {
        const reviewIds = rows.map((row) => row.id);
        const { data: counts } = await Promise.resolve(
          supabase
            .from("review_like_counts")
            .select("review_id, likes_count")
            .in("review_id", reviewIds),
        ).catch(() => ({ data: null }));
        for (const row of counts ?? []) {
          likes.set(row.review_id, Number(row.likes_count ?? 0));
        }
      }
      items = rows
        .map((row) => {
          const videoRow = Array.isArray(row.videos)
            ? (row.videos[0] ?? null)
            : row.videos;

          const videoId =
            typeof row.video_id === "string" && row.video_id
              ? row.video_id
              : videoRow?.id ?? "";

          if (!videoId) {
            return null;
          }

          return {
            id: row.id,
            userId: user.id,
            rating: toRating(row.rating),
            content: typeof row.content === "string" ? row.content : null,
            createdAt:
              typeof row.created_at === "string" ? row.created_at : null,
            videoId,
            videoTitle:
              typeof videoRow?.title === "string" && videoRow.title
                ? videoRow.title
                : "Bez tytułu",
            likeCount: likes.get(row.id) ?? 0,
          } satisfies MyReviewItem;
        })
        .filter((item): item is MyReviewItem => item !== null);
    }
  } catch {
  }

  return <MyReviewsSection items={items} currentUserId={user.id} />;
}
