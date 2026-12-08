import {
  convertToModelMessages,
  streamText,
  type UIMessage,
} from "ai";
import { auth } from "@/auth";
import {
  ASSISTANT_SYSTEM_PROMPT,
  assistantConfigured,
  buildHostContext,
} from "@/lib/assistant-context";
import { getAssistantModel } from "@/lib/ai";
import { rateLimit } from "@/lib/rate-limit";

export const maxDuration = 60;

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!assistantConfigured()) {
    return Response.json(
      {
        error:
          "Assistant is not configured. Add GROQ_API_KEY to enable free chat.",
      },
      { status: 503 },
    );
  }

  const limited = rateLimit(`assistant:${session.user.id}`, 20, 60_000);
  if (!limited.ok) {
    return Response.json(
      { error: "Too many assistant requests. Wait a minute and try again." },
      { status: 429 },
    );
  }

  const model = getAssistantModel();
  if (!model) {
    return Response.json({ error: "Assistant model unavailable." }, { status: 503 });
  }

  const body = (await req.json()) as { messages?: UIMessage[] };
  const messages = body.messages ?? [];
  if (messages.length === 0) {
    return Response.json({ error: "No messages provided." }, { status: 400 });
  }

  const context = await buildHostContext(session.user.id);
  const contextJson = JSON.stringify(context);

  try {
    const result = streamText({
      model,
      system: `${ASSISTANT_SYSTEM_PROMPT}\n\nHOST_CONTEXT_JSON:\n${contextJson}`,
      messages: await convertToModelMessages(messages),
      abortSignal: req.signal,
    });

    return result.toUIMessageStreamResponse({
      onError: (error) => {
        const message = error instanceof Error ? error.message : String(error);
        if (/decommissioned|deprecated|not found|does not exist|model/i.test(message)) {
          return "The Groq model is unavailable. Set GROQ_MODEL to openai/gpt-oss-120b (or another live model) and redeploy.";
        }
        if (/rate|429/i.test(message)) {
          return "Groq rate limit hit. Wait a moment and try again.";
        }
        return message.slice(0, 240) || "Assistant failed to respond. Try again shortly.";
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return Response.json(
      {
        error: /decommissioned|deprecated|not found|does not exist/i.test(message)
          ? "The Groq model is unavailable. Set GROQ_MODEL to openai/gpt-oss-120b and redeploy."
          : message.includes("rate")
            ? "Groq rate limit hit. Wait a moment and try again."
            : message.slice(0, 240) || "Assistant failed to respond. Try again shortly.",
      },
      { status: 500 },
    );
  }
}
