import { AssistantChat } from "@/components/host/assistant-chat";
import { assistantConfigured } from "@/lib/assistant-context";

export default function AssistantPage() {
  const configured = assistantConfigured();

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
        <div className="gc-panel border-dashed p-8 space-y-3">
          <h2 className="font-[family-name:var(--font-display)] text-xl">
            Add a free Groq API key
          </h2>
          <p className="text-sm text-[var(--muted)]">
            Set <code className="rounded bg-[var(--surface-muted)] px-1.5">GROQ_API_KEY</code>{" "}
            in your environment to enable the host assistant.
          </p>
        </div>
      )}
    </div>
  );
}
