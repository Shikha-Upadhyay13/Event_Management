"use client";

import { useState } from "react";

export function InvitePoster({
  src,
  alt,
}: {
  src: string;
  alt: string;
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]">
      {!loaded && (
        <div className="aspect-[1200/630] animate-pulse bg-[var(--surface-strong)]" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        onLoad={() => setLoaded(true)}
        className={`w-full ${loaded ? "block" : "absolute opacity-0"}`}
      />
    </div>
  );
}
