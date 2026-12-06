import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const session = await auth();
  const params = await searchParams;
  if (session?.user) {
    redirect(params.callbackUrl || "/dashboard");
  }

  const hasGoogle =
    !!process.env.AUTH_GOOGLE_ID && !!process.env.AUTH_GOOGLE_SECRET;

  return (
    <div className="mx-auto max-w-md py-10">
      <Card>
        <CardHeader>
          <CardTitle>Host login</CardTitle>
          <CardDescription>
            Guests never need an account. Hosts sign in to create weddings and
            read the catering sheet.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {params.error && (
            <p className="text-sm text-red-700" role="alert">
              Could not sign in. Check your email link or try again.
            </p>
          )}

          <form
            className="space-y-3"
            action={async (formData) => {
              "use server";
              const email = String(formData.get("email") || "");
              try {
                await signIn("resend", {
                  email,
                  redirectTo: params.callbackUrl || "/dashboard",
                });
              } catch (error) {
                if (error instanceof AuthError) {
                  redirect(`/login?error=${error.type}`);
                }
                throw error;
              }
            }}
          >
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                required
                placeholder="you@example.com"
                className="mt-1.5"
              />
            </div>
            <Button type="submit" className="w-full">
              Email me a magic link
            </Button>
            {!process.env.AUTH_RESEND_KEY && (
              <p className="text-xs text-[var(--muted)]">
                Local mode: the magic link is printed in the server console.
              </p>
            )}
          </form>

          {hasGoogle && (
            <form
              action={async () => {
                "use server";
                await signIn("google", {
                  redirectTo: params.callbackUrl || "/dashboard",
                });
              }}
            >
              <Button type="submit" variant="outline" className="w-full">
                Continue with Google
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
