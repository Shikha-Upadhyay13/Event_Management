import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";
import { AuthError } from "next-auth";
import { devLoginAction, magicLinkAction } from "@/actions/auth";
import { SubmitButton } from "@/components/ui/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
    <div className="-mx-0 min-h-[calc(100vh-4rem)] lg:grid lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-[var(--ink)] px-10 py-12 text-[var(--surface)] lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, #0f6b5c 0%, transparent 40%), radial-gradient(circle at 80% 80%, #c9832a 0%, transparent 32%)",
          }}
        />
        <div className="relative">
          <p className="font-[family-name:var(--font-display)] text-2xl tracking-tight">
            GatherCount
          </p>
          <h1 className="mt-10 max-w-md font-[family-name:var(--font-display)] text-4xl leading-tight">
            Planner workspace for hosts and event teams
          </h1>
          <p className="mt-4 max-w-sm text-base leading-relaxed text-white/70">
            Sign in to manage gather counts, rituals, vendors, and timelines.
            Guests keep using the public invite link — they never need an
            account.
          </p>
        </div>
        <ul className="relative mt-12 space-y-4 text-sm text-white/75">
          {[
            "Hosts & family co-hosts",
            "Event planners coordinating vendors",
            "Optional authenticator 2FA after sign-in",
          ].map((item) => (
            <li key={item} className="flex gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
              {item}
            </li>
          ))}
        </ul>
      </aside>

      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <p className="text-sm font-medium tracking-[0.14em] text-[var(--accent)] uppercase">
            Planner login
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">
            Welcome back
          </h2>
          <p className="mt-2 text-[var(--muted)]">
            Sign in as a host or event planner to open your workspace.
          </p>

          <div className="mt-8 space-y-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-md)] sm:p-8">
            {errorMessage && (
              <p
                className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800"
                role="alert"
              >
                {errorMessage}
              </p>
            )}

            {!hasResend && (
              <form action={devLoginAction} className="space-y-4">
                <input type="hidden" name="callbackUrl" value={callbackUrl} />
                <div>
                  <Label htmlFor="dev-email">Work email</Label>
                  <Input
                    id="dev-email"
                    name="email"
                    type="email"
                    required
                    defaultValue="host@gathercount.local"
                    className="mt-1.5 h-11"
                  />
                </div>
                <SubmitButton className="w-full" size="lg" pendingLabel="Signing in…">
                  Continue without email
                </SubmitButton>
                <p className="text-xs text-[var(--muted)]">
                  Local mode: signs you in immediately. No inbox required.
                </p>
              </form>
            )}

            {hasResend && (
              <form action={magicLinkAction} className="space-y-4">
                <input type="hidden" name="callbackUrl" value={callbackUrl} />
                <div>
                  <Label htmlFor="email">Work email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    required
                    placeholder="you@studio.com"
                    className="mt-1.5 h-11"
                  />
                </div>
                <SubmitButton className="w-full" size="lg" pendingLabel="Sending…">
                  Email me a magic link
                </SubmitButton>
                <p className="text-xs text-[var(--muted)]">
                  We will send a one-time sign-in link. No password to remember.
                </p>
              </form>
            )}

            {hasGoogle && (
              <>
                <div className="relative py-1 text-center text-xs text-[var(--muted)]">
                  <span className="absolute inset-x-0 top-1/2 border-t border-[var(--border)]" />
                  <span className="relative bg-[var(--surface)] px-3">or</span>
                </div>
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
                  <SubmitButton
                    variant="outline"
                    className="w-full"
                    size="lg"
                    pendingLabel="Redirecting…"
                  >
                    Continue with Google
                  </SubmitButton>
                </form>
              </>
            )}
          </div>

          <p className="mt-6 text-center text-sm text-[var(--muted)]">
            New here?{" "}
            <Link
              href="/login"
              className="font-medium text-[var(--accent-hover)] hover:underline"
            >
              Start with the same sign-in
            </Link>{" "}
            — your first event creates the planner workspace.{" "}
            <Link href="/" className="hover:underline">
              Back to home
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
