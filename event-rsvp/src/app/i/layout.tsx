export default function GuestLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[var(--background)]">
      <div className="border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-center">
        <p className="font-[family-name:var(--font-display)] text-sm tracking-wide text-[var(--muted)]">
          GatherCount invite
        </p>
      </div>
      <div className="mx-auto max-w-xl px-4 py-6 pb-28">{children}</div>
    </div>
  );
}
