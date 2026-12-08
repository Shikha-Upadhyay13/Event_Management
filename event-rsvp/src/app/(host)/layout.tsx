import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { HostShell } from "@/components/host/host-shell";
import { withDbRetry } from "@/lib/db";
import { prisma } from "@/lib/prisma";

export default async function HostLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  if (!session.user.twoFactorVerified && session.user.id) {
    const gated = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: { twoFactorEnabled: true },
      }),
    );
    if (gated?.twoFactorEnabled) {
      redirect("/login/2fa");
    }
  }

  async function signOutAction() {
    "use server";
    await signOut({ redirectTo: "/" });
  }

  return (
    <HostShell
      userName={session.user.name || "Host workspace"}
      userEmail={session.user.email || ""}
      signOutAction={signOutAction}
    >
      {children}
    </HostShell>
  );
}
