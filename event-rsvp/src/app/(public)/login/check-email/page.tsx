import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function CheckEmailPage() {
  const consoleMode = !process.env.AUTH_RESEND_KEY;

  return (
    <div className="mx-auto max-w-md py-10">
      <Card>
        <CardHeader>
          <CardTitle>Check for your link</CardTitle>
          <CardDescription>
            {consoleMode
              ? "Email delivery is not configured yet. In local mode the magic link is printed in the terminal running npm run dev."
              : "We sent a sign-in link to your email. It may take a minute."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {consoleMode && (
            <p className="rounded-md bg-[var(--surface-muted)] p-3 text-sm text-[var(--muted)]">
              Look for a line starting with <code>[dev-auth] Magic link</code>,
              or use <strong>Continue without email</strong> on the login page.
            </p>
          )}
          <Button asChild variant="outline" className="w-full">
            <Link href="/login">Back to login</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
