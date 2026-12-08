import type { VendorCategory } from "@prisma/client";
import {
  resolveVendorAvatarUrl,
  vendorInitials,
} from "@/lib/vendors";
import { cn } from "@/lib/utils";

const SIZE = {
  sm: "h-11 w-11 text-xs",
  md: "h-14 w-14 text-sm",
  lg: "h-24 w-24 text-2xl",
  xl: "h-32 w-32 text-3xl",
} as const;

export function VendorAvatar({
  name,
  slug,
  category,
  avatarUrl,
  size = "md",
  className,
}: {
  name: string;
  slug: string;
  category: VendorCategory;
  avatarUrl?: string | null;
  size?: keyof typeof SIZE;
  className?: string;
}) {
  const src = resolveVendorAvatarUrl({ slug, category, avatarUrl });
  const initials = vendorInitials(name);

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 overflow-hidden rounded-full border-2 border-[var(--surface)] bg-[var(--surface-muted)] shadow-[var(--shadow-sm)] ring-1 ring-[var(--border)]",
        SIZE[size],
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        className="h-full w-full object-cover"
        loading="lazy"
      />
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[var(--accent-soft)] font-semibold text-[var(--accent-hover)] opacity-0">
        {initials}
      </span>
    </span>
  );
}
