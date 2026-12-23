"use client";

import { useState } from "react";
import { Film, Play } from "lucide-react";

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
  size = "md",
  showPlayOnHover = true,
  loading = "lazy",
  className = "rounded-lg border border-neutral-800",
}: VideoThumbnailProps) {
  const [failed, setFailed] = useState(false);
  const small = size === "sm";

  return (
    <span className={`relative isolate block aspect-video overflow-hidden bg-neutral-900 ${className}`}>
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          loading={loading}
          decoding="async"
          onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover ${showPlayOnHover ? "transition-transform duration-300 group-hover:scale-105 group-focus-visible:scale-105 motion-reduce:transform-none" : ""}`}
        />
      ) : (
        <span role="img" aria-label={alt} className="absolute inset-0 grid place-items-center text-neutral-600">
          <Film aria-hidden="true" className={small ? "size-5" : "size-10"} />
        </span>
      )}
      {showPlayOnHover && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-black/45 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 group-aria-selected:opacity-100">
          <span className={`grid place-items-center rounded-full bg-[#cb6ce6] text-white shadow-lg ${small ? "size-7" : "size-12"}`}>
            <Play className={`translate-x-[1px] fill-current ${small ? "size-4" : "size-6"}`} />
          </span>
        </span>
      )}
    </span>
  );
}