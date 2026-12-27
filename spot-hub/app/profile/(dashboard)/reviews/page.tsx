import { redirect } from "next/navigation";
import { createClient } from "../../../../lib/supabase/server";
import MyReviewsSection, {
  type MyReviewItem,
} from "../../../../components/MyReviewsSection";

export const instant = false;

type MyReviewVideoRow = {
  id: string;
  title: string | null;
  thumbnail_url: string | null;
};

type MyReviewLikeRow = {
  user_id: string;
};

type MyReviewRow = {
  id: string;
  user_id: string;
  rating: number | null;
  content: string | null;
  created_at: string | null;
  video_id: string | null;
  videos: MyReviewVideoRow | MyReviewVideoRow[] | null;
  review_likes: MyReviewLikeRow[] | null;
};

function toRating(value: number | null | undefined): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, Math.min(5, value));
  }
  return 0;
}

export default async function ReviewsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  let items: MyReviewItem[] = [];

  try {
    const { data, error } = await supabase
      .from("reviews")
      .select(
        "id, user_id, rating, content, created_at, video_id, videos(id, title, thumbnail_url), review_likes(user_id)",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      items = (data as MyReviewRow[])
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
            userId: row.user_id,
            rating: toRating(row.rating),
            content: typeof row.content === "string" ? row.content : null,
            createdAt:
              typeof row.created_at === "string" ? row.created_at : null,
            videoId,
            videoTitle:
              typeof videoRow?.title === "string" && videoRow.title
                ? videoRow.title
                : "Bez tytułu",
            likeCount: Array.isArray(row.review_likes)
              ? row.review_likes.length
              : 0,
          } satisfies MyReviewItem;
        })
        .filter((item): item is MyReviewItem => item !== null);
    }
  } catch {
  }

  return <MyReviewsSection items={items} currentUserId={user.id} />;
}
