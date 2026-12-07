import { createOpenAI } from "@ai-sdk/openai";

export function assistantConfigured() {
  return Boolean(process.env.GROQ_API_KEY);
}

export function posterAiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY);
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

  const modelId = process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile";
  return groq(modelId);
}
