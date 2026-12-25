"use client";

import { useState } from "react";
import { User } from "lucide-react";

type SupporterAvatarProps = {
  src: string | null;
  alt: string;
};

export default function SupporterAvatar({ src, alt }: SupporterAvatarProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-800 text-neutral-400">
        <User className="h-5 w-5" aria-hidden="true" />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-10 w-10 shrink-0 rounded-full object-cover"
    />
  );
}
