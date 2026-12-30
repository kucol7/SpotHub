"use client";

import { useState } from "react";
import { Film } from "lucide-react";
import PlayOverlay from "./PlayOverlay";

type VideoThumbnailProps = {
  src: string | null;
  alt: string;
  size?: "sm" | "md";
  showPlayOnHover?: boolean;
  loading?: "lazy" | "eager";
  className?: string;
};

export default function VideoThumbnail(props: VideoThumbnailProps) {
  const src = props.src?.trim() || null;
  return <ThumbnailFrame key={src} {...props} src={src} />;
}

function ThumbnailFrame({
  src,
  alt,
  showPlayOnHover = true,
  loading = "lazy",
  className = "rounded-lg border border-sh-line",
}: VideoThumbnailProps) {
  const [failed, setFailed] = useState(false);

  return (
    <span className={`relative isolate block aspect-video overflow-hidden bg-sh-panel ${className}`}>
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          loading={loading}
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <span role="img" aria-label={alt} className="absolute inset-0 grid place-items-center text-sh-muted">
          <Film aria-hidden="true" size={18} strokeWidth={1.5} />
        </span>
      )}
      {showPlayOnHover && <PlayOverlay />}
    </span>
  );
}