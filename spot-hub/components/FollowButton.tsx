"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createClient } from "../lib/supabase/client";

type FollowButtonProps = {
  currentUserId: string | null;
  targetUserId: string;
  initialIsFollowing: boolean;
  onFollowersChange?: (delta: number) => void;
};

export default function FollowButton({
  currentUserId,
  targetUserId,
  initialIsFollowing,
  onFollowersChange,
}: FollowButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    if (!currentUserId) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }

    if (loading) {
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      if (isFollowing) {
        const { error } = await supabase
          .from("follows")
          .delete()
          .eq("follower_id", currentUserId)
          .eq("following_id", targetUserId);

        if (error) {
          throw error;
        }

        setIsFollowing(false);
        onFollowersChange?.(-1);
      } else {
        const { error } = await supabase
          .from("follows")
          .insert({ follower_id: currentUserId, following_id: targetUserId });

        if (error) {
          throw error;
        }

        setIsFollowing(true);
        onFollowersChange?.(1);
      }
    } catch {
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      aria-busy={loading}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-sh-line bg-sh-panel px-4 py-2 text-sm font-semibold hover:bg-sh-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 disabled:cursor-not-allowed disabled:opacity-60 transition-[color,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${isFollowing ? "text-purple-400" : "text-sh-text"}`}
    >
      {loading && <Loader2 size={18} strokeWidth={1.5} aria-hidden="true" className="motion-safe:animate-spin" />}
      {isFollowing ? "Obserwujesz" : "Obserwuj"}
    </button>
  );
}
