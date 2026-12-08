import { createOpenAI } from "@ai-sdk/openai";

const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";

/** Models Groq shut down for free/developer tiers (see Groq deprecations). */
const RETIRED_GROQ_MODELS = new Set([
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant",
  "llama3-70b-8192",
  "llama3-8b-8192",
  "mixtral-8x7b-32768",
  "gemma2-9b-it",
]);

export function assistantConfigured() {
  return Boolean(process.env.GROQ_API_KEY);
}

export function posterAiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function resolveGroqModelId(configured?: string | null) {
  const requested = configured?.trim() || DEFAULT_GROQ_MODEL;
  if (RETIRED_GROQ_MODELS.has(requested)) {
    return DEFAULT_GROQ_MODEL;
  }
  return requested;
}

export function getAssistantModel() {
  if (!assistantConfigured()) {
    return null;
  }

  const groq = createOpenAI({
    baseURL: "https://api.groq.com/openai/v1",
    apiKey: process.env.GROQ_API_KEY,
    name: "groq",
  });

  return groq(resolveGroqModelId(process.env.GROQ_MODEL));
}
