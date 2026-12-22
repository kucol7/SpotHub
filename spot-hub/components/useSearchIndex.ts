"use client";

import { useEffect, useState } from "react";
import { createSearchIndex, type SearchVideo } from "@/lib/search";

type Index = ReturnType<typeof createSearchIndex>;
let pending: Promise<Index> | undefined;
let expires = 0;

function getIndex() {
  if (!pending || Date.now() >= expires) {
    expires = Date.now() + 60000;
    pending = fetch("/api/search-index")
      .then(async response => {
        if (!response.ok) throw new Error();
        const videos: SearchVideo[] = await response.json();
        return createSearchIndex(videos);
      })
      .catch(error => {
        pending = undefined;
        throw error;
      });
  }
  return pending;
}

export function useSearchIndex() {
  const [index, setIndex] = useState<Index | null>();
  useEffect(() => {
    let active = true;
    getIndex().then(
      data => { if (active) setIndex(data); },
      () => { if (active) setIndex(null); },
    );
    return () => { active = false; };
  }, []);
  return index;
}