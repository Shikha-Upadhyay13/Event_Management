"use client";

import { useMemo, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const SUGGESTIONS = [
  "How many veg plates for Sangeet?",
  "Who replied so far?",
  "Summarize catering for WhatsApp",
];

function messageText(message: {
  parts?: Array<{ type: string; text?: string }>;
}): string {
  if (!message.parts?.length) return "";
  return message.parts
    .filter((part) => part.type === "text" && part.text)
    .map((part) => part.text)
    .join("");
}

export function AssistantChat() {
  const [input, setInput] = useState("");
  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/assistant" }),
    [],
  );

  const { messages, sendMessage, status, error, stop } = useChat({
    transport,
  });

  const busy = status === "submitted" || status === "streaming";

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    await sendMessage({ text });
  }

  return (
    <div className="flex min-h-[28rem] flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="space-y-3 text-sm text-[var(--muted)]">
            <p>
              Ask about your events, RSVPs, and catering counts. Answers come
              only from your GatherCount data.
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="rounded-md border border-[var(--border)] px-3 py-1.5 text-left text-[var(--foreground)] transition-colors hover:bg-[var(--surface-muted)]"
                  onClick={() => void sendMessage({ text: suggestion })}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`max-w-[90%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${
              message.role === "user"
                ? "ml-auto bg-[var(--ink)] text-white"
                : "bg-[var(--surface-muted)] text-[var(--foreground)]"
            }`}
          >
            {messageText(message)}
          </div>
        ))}

        {error && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
            {error.message || "Assistant request failed."}
          </p>
        )}
      </div>

      <form
        onSubmit={onSubmit}
        className="border-t border-[var(--border)] p-3 space-y-2"
      >
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about catering, replies, or a WhatsApp summary…"
          rows={2}
          disabled={busy}
        />
        <div className="flex justify-end gap-2">
          {busy && (
            <Button type="button" variant="outline" size="sm" onClick={() => stop()}>
              Stop
            </Button>
          )}
          <Button type="submit" size="sm" disabled={busy || !input.trim()}>
            {busy ? "Thinking…" : "Send"}
          </Button>
        </div>
      </form>
    </div>
  );
}
