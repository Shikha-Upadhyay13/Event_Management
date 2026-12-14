export default function GuestLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_top,var(--hero-glow),transparent_65%)]"
      />
      <div className="relative border-b border-[var(--border)]/80 bg-[var(--surface)]/90 px-4 py-3.5 text-center shadow-[0_1px_0_rgba(21,32,43,0.03)] backdrop-blur-md">
        <p className="inline-flex items-center gap-2 font-[family-name:var(--font-display)] text-sm tracking-wide text-[var(--foreground)]">
          <span
            aria-hidden
            className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--accent)] text-[0.65rem] font-semibold text-[var(--accent-foreground)]"
          >
            G
          </span>
          GatherCount invite
        </p>
      </div>
      <div className="relative mx-auto max-w-xl px-4 py-7 pb-28">{children}</div>
    </div>
  );
}
