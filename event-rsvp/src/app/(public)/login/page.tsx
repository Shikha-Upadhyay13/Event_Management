import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";
import { AuthError } from "next-auth";
import { devLoginAction, magicLinkAction } from "@/actions/auth";
import { SubmitButton } from "@/components/ui/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function loginErrorMessage(code?: string) {
  if (!code) return null;
  if (code === "CallbackRouteError" || code === "CredentialsSignin") {
    return "Sign-in failed — the database may still be waking up. Wait a moment and try again.";
  }
  return `Could not sign in (${code}). Try again.`;
}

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
  const hasResend = !!process.env.AUTH_RESEND_KEY;
  const callbackUrl = params.callbackUrl || "/dashboard";
  const errorMessage = loginErrorMessage(params.error);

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
          {errorMessage && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
              {errorMessage}
            </p>
          )}

          {!hasResend && (
            <form action={devLoginAction} className="space-y-3">
              <input type="hidden" name="callbackUrl" value={callbackUrl} />
              <div>
                <Label htmlFor="dev-email">Email</Label>
                <Input
                  id="dev-email"
                  name="email"
                  type="email"
                  required
                  defaultValue="host@gathercount.local"
                  className="mt-1.5"
                />
              </div>
              <SubmitButton className="w-full" pendingLabel="Signing in…">
                Continue without email
              </SubmitButton>
              <p className="text-xs text-[var(--muted)]">
                Local mode: signs you in immediately. No inbox required.
              </p>
            </form>
          )}

          {hasResend && (
            <form action={magicLinkAction} className="space-y-3">
              <input type="hidden" name="callbackUrl" value={callbackUrl} />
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
              <SubmitButton className="w-full" pendingLabel="Sending…">
                Email me a magic link
              </SubmitButton>
            </form>
          )}

          {hasGoogle && (
            <form
              action={async () => {
                "use server";
                try {
                  await signIn("google", { redirectTo: callbackUrl });
                } catch (error) {
                  if (error instanceof AuthError) {
                    redirect(`/login?error=${error.type}`);
                  }
                  throw error;
                }
              }}
            >
              <SubmitButton variant="outline" className="w-full" pendingLabel="Redirecting…">
                Continue with Google
              </SubmitButton>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
