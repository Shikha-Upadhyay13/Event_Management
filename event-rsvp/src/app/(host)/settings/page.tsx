import { auth, signOut } from "@/auth";
import { Button } from "@/components/ui/button";

export default async function SettingsPage() {
  const session = await auth();

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl">
          Settings
        </h1>
        <p className="text-[var(--muted)]">Host account for this workspace.</p>
      </div>
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <div>
          <p className="text-sm text-[var(--muted)]">Signed in as</p>
          <p className="font-medium">{session?.user?.email}</p>
        </div>
        <div>
          <p className="text-sm text-[var(--muted)]">Name</p>
          <p className="font-medium">{session?.user?.name || "—"}</p>
        </div>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/" });
          }}
        >
          <Button type="submit" variant="outline">
            Sign out
          </Button>
        </form>
      </div>
    </div>
  );
}
