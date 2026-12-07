import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { TwoFactorChallengeForm } from "@/components/auth/two-factor-challenge-form";
import { withDbRetry } from "@/lib/db";
import { prisma } from "@/lib/prisma";

export default async function TwoFactorLoginPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  if (session.user.twoFactorVerified) {
    redirect("/dashboard");
  }

  const user = await withDbRetry(() =>
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { twoFactorEnabled: true },
    }),
  );

  if (!user?.twoFactorEnabled) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
      <p className="font-[family-name:var(--font-display)] text-sm tracking-[0.18em] text-[var(--accent-hover)] uppercase">
        GatherCount
      </p>
      <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl text-[var(--foreground)]">
        Two-factor authentication
      </h1>
      <p className="mt-2 text-sm text-[var(--muted)]">
        Enter the 6-digit code from your authenticator app, or a backup code.
      </p>
      <div className="mt-8">
        <TwoFactorChallengeForm />
      </div>
    </div>
  );
}
