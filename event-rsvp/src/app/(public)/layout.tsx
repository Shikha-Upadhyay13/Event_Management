import { auth } from "@/auth";
import { PublicShell } from "@/components/public/public-shell";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <PublicShell signedIn={Boolean(session?.user)}>{children}</PublicShell>
  );
}
