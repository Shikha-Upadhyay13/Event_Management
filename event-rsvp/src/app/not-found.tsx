import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-20 text-center">
      <h1 className="font-[family-name:var(--font-display)] text-3xl">
        Page not found
      </h1>
      <p className="mt-2 text-[var(--muted)]">
        That invite or event does not exist, or you do not have access.
      </p>
      <Button asChild className="mt-6">
        <Link href="/">Go home</Link>
      </Button>
    </div>
  );
}
