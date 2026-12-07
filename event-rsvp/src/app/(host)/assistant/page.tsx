import { AssistantChat } from "@/components/host/assistant-chat";
import { assistantConfigured } from "@/lib/assistant-context";

export default function AssistantPage() {
  const configured = assistantConfigured();

  return (
    <div className="-mx-4 -my-6 lg:-mx-8 lg:-my-8">
      {configured ? (
        <AssistantChat />
      ) : (
        <div className="mx-auto max-w-xl p-8">
          <div className="gc-panel border-dashed space-y-3 p-8">
            <h1 className="font-[family-name:var(--font-display)] text-3xl">
              Assistant
            </h1>
            <p className="text-sm text-[var(--muted)]">
              Add{" "}
              <code className="rounded bg-[var(--surface-muted)] px-1.5">
                GROQ_API_KEY
              </code>{" "}
              to enable a ChatGPT-style assistant grounded in your RSVP data.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
