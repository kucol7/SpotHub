"use client";

import { useEffect, useRef, useState } from "react";

export default function VideoViews({ videoId, initial }: { videoId: string; initial: string }) {
  const counted = useRef<string | null>(null);
  const [views, setViews] = useState(initial);

  useEffect(() => {
    if (counted.current === videoId) return;
    counted.current = videoId;
    fetch(`/api/videos/${encodeURIComponent(videoId)}/view`, { method: "POST", keepalive: true })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (counted.current === videoId && Number.isInteger(data?.viewsCount)) {
          setViews(String(data.viewsCount));
        }
      })
      .catch(() => undefined);
  }, [videoId]);

  return <span>{views}</span>;
}