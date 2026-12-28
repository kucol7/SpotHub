"use client";

import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { usePathname } from "next/navigation";
import { createClient } from "../lib/supabase/client";

type Profile = { username: string | null; avatar_url: string | null };

type UserLibraryContextValue = {
  user: User | null;
  profile: Profile | null;
  authReady: boolean;
  refreshProfile: () => Promise<void>;
  userId: string | null;
  ready: boolean;
  isWatched: (videoId: string) => boolean;
  isInWatchlist: (videoId: string) => boolean;
  setWatched: (videoId: string, watched: boolean) => void;
  setInWatchlist: (videoId: string, inWatchlist: boolean) => void;
};

const UserLibraryContext = createContext<UserLibraryContextValue>({
  user: null,
  profile: null,
  authReady: false,
  refreshProfile: async () => {},
  userId: null,
  ready: false,
  isWatched: () => false,
  isInWatchlist: () => false,
  setWatched: () => {},
  setInWatchlist: () => {},
});

export function useUserLibrary(): UserLibraryContextValue {
  return useContext(UserLibraryContext);
}

type IdRow = { video_id: string | null };

function rowsToIdSet(rows: IdRow[] | null | undefined): Set<string> {
  const result = new Set<string>();
  if (!rows) {
    return result;
  }
  for (const row of rows) {
    if (typeof row?.video_id === "string" && row.video_id) {
      result.add(row.video_id);
    }
  }
  return result;
}

function LibraryLoader({ load }: { load: () => void }) {
  const pathname = usePathname();
  const needsLibrary = ["/", "/all", "/search"].includes(pathname) ||
    pathname.startsWith("/category/") || pathname.startsWith("/watch/") ||
    (pathname.startsWith("/profile/") &&
      !["/profile/security", "/profile/edit", "/profile/settings"].includes(pathname));
  useEffect(() => {
    if (needsLibrary) load();
  }, [needsLibrary, load]);
  return null;
}

export function UserLibraryProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const userId = user?.id ?? null;
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [watchedIds, setWatchedIds] = useState<Set<string>>(new Set());
  const [watchlistIds, setWatchlistIds] = useState<Set<string>>(new Set());
  const currentId = useRef<string | null>(null);
  const profileRequest = useRef(0);
  const pending = useRef<{
    watched: Map<string, boolean>;
    watchlist: Map<string, boolean>;
  } | null>(null);

  const refreshProfile = useCallback(async () => {
    const id = currentId.current;
    if (!id) return;
    const request = ++profileRequest.current;
    try {
      const { data, error } = await createClient().from("profiles")
        .select("username, avatar_url").eq("id", id).maybeSingle<Profile>();
      if (!error && request === profileRequest.current) setProfile(data);
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    const supabase = createClient();
    let version = 0;
    function update(next: User | null) {
      const id = next?.id ?? null;
      if (currentId.current !== id) {
        currentId.current = id;
        profileRequest.current += 1;
        pending.current = null;
        setProfile(null);
        setLoaded(false);
        setWatchedIds(new Set());
        setWatchlistIds(new Set());
      }
      setUser(next);
      setAuthReady(true);
    }
    async function handleLogin() {
      const request = ++version;
      const { data } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
      if (request === version) update(data.user);
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      version += 1;
      update(session?.user ?? null);
      if (event === "USER_UPDATED") void Promise.resolve().then(refreshProfile);
    });
    window.addEventListener("spot-hub:login", handleLogin);
    return () => {
      version += 1;
      profileRequest.current += 1;
      pending.current = null;
      subscription.unsubscribe();
      window.removeEventListener("spot-hub:login", handleLogin);
    };
  }, [refreshProfile]);

  useEffect(() => {
    if (userId) void refreshProfile();
  }, [userId, refreshProfile]);

  const ensureLibraryLoaded = useCallback(() => {
    if (!userId || userId !== currentId.current || loaded || pending.current) return;
    const request = { watched: new Map<string, boolean>(), watchlist: new Map<string, boolean>() };
    pending.current = request;
    const supabase = createClient();
    async function readIds(table: string, id: string) {
      try {
        const { data } = await supabase.from(table).select("video_id").eq("user_id", id);
        return rowsToIdSet(data);
      } catch {
        return new Set<string>();
      }
    }
    void Promise.all([
      readIds("watched_history", userId),
      readIds("watchlist", userId),
    ]).then(([watched, watchlist]) => {
      if (request !== pending.current) return;
      pending.current = null;
      request.watched.forEach((value, id) => value ? watched.add(id) : watched.delete(id));
      request.watchlist.forEach((value, id) => value ? watchlist.add(id) : watchlist.delete(id));
      setWatchedIds(watched);
      setWatchlistIds(watchlist);
      setLoaded(true);
    });
  }, [userId, loaded]);

  const isWatched = useCallback(
    (videoId: string) => watchedIds.has(videoId),
    [watchedIds],
  );

  const isInWatchlist = useCallback(
    (videoId: string) => watchlistIds.has(videoId),
    [watchlistIds],
  );

  const setWatched = useCallback((videoId: string, watched: boolean) => {
    if (!userId || userId !== currentId.current) return;
    pending.current?.watched.set(videoId, watched);
    setWatchedIds((prev) => {
      const next = new Set(prev);
      if (watched) {
        next.add(videoId);
      } else {
        next.delete(videoId);
      }
      return next;
    });
  }, [userId]);

  const setInWatchlist = useCallback((videoId: string, inWatchlist: boolean) => {
    if (!userId || userId !== currentId.current) return;
    pending.current?.watchlist.set(videoId, inWatchlist);
    setWatchlistIds((prev) => {
      const next = new Set(prev);
      if (inWatchlist) {
        next.add(videoId);
      } else {
        next.delete(videoId);
      }
      return next;
    });
  }, [userId]);

  const value: UserLibraryContextValue = {
    user,
    profile,
    authReady,
    refreshProfile,
    userId,
    ready: authReady && (!userId || loaded),
    isWatched,
    isInWatchlist,
    setWatched,
    setInWatchlist,
  };

  return (
    <UserLibraryContext.Provider value={value}>
      <Suspense fallback={null}>
        <LibraryLoader load={ensureLibraryLoaded} />
      </Suspense>
      {children}
    </UserLibraryContext.Provider>
  );
}
