import { AssistantChat } from "@/components/host/assistant-chat";
import { assistantGatewayConfigured } from "@/lib/assistant-context";

export default function AssistantPage() {
  const configured = assistantGatewayConfigured();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl">
          Assistant
        </h1>
        <p className="text-[var(--muted)]">
          Answers only from your events and RSVP data — never invents guests.
        </p>
      </div>

      {configured ? (
        <AssistantChat />
      ) : (
        <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 space-y-3">
          <h2 className="font-[family-name:var(--font-display)] text-xl">
            Connect Neon AI Gateway
          </h2>
          <p className="text-sm text-[var(--muted)]">
            The chat UI is ready. Add gateway credentials and prepaid AI credits
            to enable answers from your wedding data.
          </p>
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            <li>
              In this project folder run{" "}
              <code className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5">
                neon env pull --service ai-gateway
              </code>
            </li>
            <li>
              Buy AI Gateway credits in Neon Billing (Free plan works with a
              card + prepaid credits).
            </li>
            <li>Restart the Next.js server and refresh this page.</li>
          </ol>
        </div>
      )}
    </div>
  );
}
