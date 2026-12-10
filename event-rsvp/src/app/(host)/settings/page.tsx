import { auth, signOut } from "@/auth";
import { SettingsShell } from "@/components/host/settings-shell";
import { withDbRetry } from "@/lib/db";
import { prisma } from "@/lib/prisma";
import { whatsappOpsStatus } from "@/lib/whatsapp-ops";

export default async function SettingsPage() {
  const session = await auth();
  const userId = session?.user?.id;

  const user = userId
    ? await withDbRetry(() =>
        prisma.user.findUnique({
          where: { id: userId },
          select: {
            email: true,
            name: true,
            emailVerified: true,
            createdAt: true,
            twoFactorEnabled: true,
          },
        }),
      )
    : null;

  const authMethods = [
    {
      id: "resend",
      label: "Email magic link",
      description: "Passwordless sign-in via Resend email.",
      enabled: Boolean(process.env.AUTH_RESEND_KEY),
    },
    {
      id: "google",
      label: "Google",
      description: "Sign in with a Google account.",
      enabled: Boolean(
        process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
      ),
    },
    {
      id: "dev-login",
      label: "Continue without email",
      description: "Local/dev credentials login when Resend is not configured.",
      enabled: !process.env.AUTH_RESEND_KEY,
    },
  ];

  async function signOutAction() {
    "use server";
    await signOut({ redirectTo: "/" });
  }

  return (
    <SettingsShell
      email={user?.email ?? session?.user?.email ?? ""}
      name={user?.name ?? session?.user?.name ?? ""}
      emailVerified={Boolean(user?.emailVerified)}
      accountCreatedAt={user?.createdAt?.toISOString() ?? null}
      twoFactorEnabled={Boolean(user?.twoFactorEnabled)}
      authMethods={authMethods}
      whatsappStatus={whatsappOpsStatus()}
      signOutAction={signOutAction}
    />
  );
}
