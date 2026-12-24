import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { RegisterForm } from "@/components/auth/register-form";

export default async function RegisterPage() {
  const session = await auth();
  if (session?.user) {
    redirect("/dashboard");
  }
  if (process.env.AUTH_ALLOW_REGISTER === "false") {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <p className="text-sm font-medium tracking-[0.14em] text-[var(--accent)] uppercase">
          Planner account
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">
          Create an account
        </h1>
        <p className="mt-2 text-[var(--muted)]">
          Choose a username and password. Guests still reply from the invite
          link without signing in.
        </p>
        <div className="mt-8 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-md)] sm:p-8">
          <RegisterForm />
        </div>
        <p className="mt-6 text-center text-sm text-[var(--muted)]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-[var(--accent-hover)] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
