"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/button";
import {
  HOST_PREFERENCES_EVENT,
  readHostPreferences,
} from "@/lib/host-preferences";
import { cn } from "@/lib/utils";

const SUGGESTIONS = [
  {
    title: "Catering counts",
    prompt: "How many veg and non-veg plates do I need per ceremony?",
  },
  {
    title: "Who replied",
    prompt: "List households that have replied so far, with party sizes.",
  },
  {
    title: "Vendor match",
    prompt:
      "Using my live plate counts and city, which curated vendors should I shortlist and why?",
  },
  {
    title: "WhatsApp summary",
    prompt: "Write a WhatsApp-ready catering summary I can paste to my caterer.",
  },
] as const;

type StoredMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  parts?: Array<{ type: string; text?: string }>;
};

type Thread = {
  id: string;
  title: string;
  updatedAt: number;
  messages: StoredMessage[];
};

const STORAGE_KEY = "gathercount.assistant.threads.v1";

function messageText(message: {
  parts?: Array<{ type: string; text?: string }>;
}): string {
  if (!message.parts?.length) return "";
  return message.parts
    .filter((part) => part.type === "text" && part.text)
    .map((part) => part.text)
    .join("");
}

function createId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadThreads(): Thread[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Thread[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveThreads(threads: Thread[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(threads.slice(0, 30)));
}

function titleFromPrompt(text: string) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= 42) return clean || "New chat";
  return `${clean.slice(0, 42)}…`;
}

export function AssistantChat() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const [showTips, setShowTips] = useState(true);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    function applyPrefs() {
      setShowTips(readHostPreferences().assistantTips);
    }
    applyPrefs();
    window.addEventListener(HOST_PREFERENCES_EVENT, applyPrefs);
    return () => window.removeEventListener(HOST_PREFERENCES_EVENT, applyPrefs);
  }, []);

  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/assistant" }),
    [],
  );

  const { messages, sendMessage, status, error, stop, setMessages } = useChat({
    transport,
    id: activeId ?? "empty",
  });

  const busy = status === "submitted" || status === "streaming";

  useEffect(() => {
    const existing = loadThreads();
    if (existing.length === 0) {
      const first: Thread = {
        id: createId(),
        title: "New chat",
        updatedAt: Date.now(),
        messages: [],
      };
      setThreads([first]);
      setActiveId(first.id);
      saveThreads([first]);
    } else {
      setThreads(existing);
      setActiveId(existing[0].id);
      setMessages(existing[0].messages as never[]);
    }
    setHydrated(true);
  }, [setMessages]);

  useEffect(() => {
    if (!hydrated || !activeId) return;
    setThreads((prev) => {
      const next = prev.map((thread) =>
        thread.id === activeId
          ? {
              ...thread,
              updatedAt: Date.now(),
              messages: messages as StoredMessage[],
              title:
                thread.title === "New chat" && messages.length > 0
                  ? titleFromPrompt(messageText(messages[0]))
                  : thread.title,
            }
          : thread,
      );
      saveThreads(next);
      return next;
    });
  }, [messages, activeId, hydrated]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, status]);

  const startNewChat = useCallback(() => {
    const thread: Thread = {
      id: createId(),
      title: "New chat",
      updatedAt: Date.now(),
      messages: [],
    };
    setThreads((prev) => {
      const next = [thread, ...prev];
      saveThreads(next);
      return next;
    });
    setActiveId(thread.id);
    setMessages([]);
    setInput("");
    textareaRef.current?.focus();
  }, [setMessages]);

  const openThread = useCallback(
    (id: string) => {
      const thread = threads.find((item) => item.id === id);
      if (!thread) return;
      setActiveId(id);
      setMessages(thread.messages as never[]);
      setInput("");
    },
    [setMessages, threads],
  );

  const deleteThread = useCallback(
    (id: string) => {
      setThreads((prev) => {
        const next = prev.filter((thread) => thread.id !== id);
        if (next.length === 0) {
          const fresh: Thread = {
            id: createId(),
            title: "New chat",
            updatedAt: Date.now(),
            messages: [],
          };
          saveThreads([fresh]);
          setActiveId(fresh.id);
          setMessages([]);
          return [fresh];
        }
        saveThreads(next);
        if (activeId === id) {
          setActiveId(next[0].id);
          setMessages(next[0].messages as never[]);
        }
        return next;
      });
    },
    [activeId, setMessages],
  );

  async function submitPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    await sendMessage({ text: trimmed });
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    await submitPrompt(input);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submitPrompt(input);
    }
  }

  function autoGrow() {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }

  async function copyText(text: string) {
    await navigator.clipboard.writeText(text);
  }

  if (!hydrated) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center text-sm text-[var(--muted)]">
        Loading assistant…
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] min-h-[32rem] w-full overflow-hidden border-t border-[var(--border)] bg-[var(--surface)]">
      <aside
        className={cn(
          "w-64 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface-hover)]/60",
          sidebarOpen ? "flex" : "hidden lg:flex",
        )}
      >
        <div className="flex items-center gap-2 border-b border-[var(--border)] p-3">
          <Button type="button" size="sm" className="w-full" onClick={startNewChat}>
            New chat
          </Button>
        </div>
        <div className="flex-1 space-y-1 overflow-y-auto p-2">
          {threads.map((thread) => (
            <div
              key={thread.id}
              className={cn(
                "group flex items-center gap-1 rounded-md px-2 py-2 text-sm transition-colors",
                thread.id === activeId
                  ? "bg-[var(--accent-soft)] text-[var(--accent-hover)]"
                  : "text-[var(--foreground)] hover:bg-[var(--surface)]",
              )}
            >
              <button
                type="button"
                className="min-w-0 flex-1 truncate text-left"
                onClick={() => openThread(thread.id)}
              >
                {thread.title}
              </button>
              <button
                type="button"
                className="rounded px-1 text-xs text-[var(--muted)] opacity-0 transition group-hover:opacity-100 hover:text-[var(--danger)]"
                onClick={() => deleteThread(thread.id)}
                aria-label="Delete chat"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        <p className="border-t border-[var(--border)] p-3 text-xs text-[var(--muted)]">
          Answers stay grounded in your GatherCount data.
        </p>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="md:hidden"
              onClick={() => setSidebarOpen((open) => !open)}
            >
              Chats
            </Button>
            <div>
              <p className="text-sm font-semibold text-[var(--foreground)]">
                GatherCount Assistant
              </p>
              <p className="text-xs text-[var(--muted)]">
                ChatGPT-style help from your RSVPs & catering sheet
              </p>
            </div>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={startNewChat}>
            New chat
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-6">
          {messages.length === 0 ? (
            <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
              <h2 className="font-[family-name:var(--font-display)] text-3xl tracking-tight">
                How can I help with your event?
              </h2>
              <p className="mt-2 max-w-lg text-sm text-[var(--muted)]">
                Ask in plain language. I’ll answer from your live guest replies
                and catering counts — not from the open internet.
              </p>
              {showTips ? (
                <div className="mt-8 grid w-full gap-3 sm:grid-cols-2">
                  {SUGGESTIONS.map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      className="gc-panel-interactive p-4 text-left"
                      onClick={() => void submitPrompt(item.prompt)}
                    >
                      <p className="text-sm font-semibold text-[var(--foreground)]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-sm text-[var(--muted)]">
                        {item.prompt}
                      </p>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="mt-8 text-sm text-[var(--muted)]">
                  Starter tips are off. Turn them on in Settings → Notifications.
                </p>
              )}
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-5">
              {messages.map((message) => {
                const text = messageText(message);
                const isUser = message.role === "user";
                return (
                  <div
                    key={message.id}
                    className={cn(
                      "flex gap-3",
                      isUser ? "justify-end" : "justify-start",
                    )}
                  >
                    {!isUser && (
                      <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-semibold text-[var(--accent-foreground)]">
                        GC
                      </div>
                    )}
                    <div
                      className={cn(
                        "max-w-[min(100%,42rem)] rounded-2xl px-4 py-3 text-sm leading-relaxed",
                        isUser
                          ? "bg-[var(--accent-soft)] text-[var(--accent-hover)] border border-[var(--accent-soft-border)]"
                          : "bg-[var(--surface-muted)] text-[var(--foreground)] border border-[var(--border)]",
                      )}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap">{text}</p>
                      ) : (
                        <div className="assistant-md prose-sm max-w-none">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {text || "…"}
                          </ReactMarkdown>
                        </div>
                      )}
                      {!isUser && text && (
                        <button
                          type="button"
                          className="mt-3 text-xs text-[var(--muted)] hover:text-[var(--accent-hover)]"
                          onClick={() => void copyText(text)}
                        >
                          Copy
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {busy && (
                <div className="flex items-center gap-3 text-sm text-[var(--muted)]">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-semibold text-[var(--accent-foreground)]">
                    GC
                  </div>
                  <span className="animate-pulse">Thinking…</span>
                </div>
              )}

              {error && (
                <p
                  className="rounded-md bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]"
                  role="alert"
                >
                  {error.message || "Assistant request failed."}
                </p>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <form
          onSubmit={onSubmit}
          className="w-full border-t border-[var(--border)] bg-[var(--surface)] px-3 py-3 sm:px-4"
        >
          <div className="flex w-full items-end gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                autoGrow();
              }}
              onKeyDown={onKeyDown}
              rows={1}
              placeholder="Message GatherCount Assistant…"
              disabled={busy}
              className="max-h-44 min-h-[44px] flex-1 resize-none bg-transparent px-2 py-2 text-sm text-[var(--foreground)] outline-none ring-0 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 placeholder:text-[var(--muted)]"
            />
            {busy ? (
              <Button type="button" size="sm" variant="outline" onClick={() => stop()}>
                Stop
              </Button>
            ) : (
              <Button type="submit" size="sm" disabled={!input.trim()}>
                Send
              </Button>
            )}
          </div>
          <p className="mt-2 text-center text-xs text-[var(--muted)]">
            Enter to send · Shift+Enter for a new line · Grounded on your event data only
          </p>
        </form>
      </section>
    </div>
  );
}
