import { createOpenAI } from "@ai-sdk/openai";
import { assistantGatewayConfigured } from "@/lib/assistant-context";

export function getAssistantModel() {
  if (!assistantGatewayConfigured()) {
    return null;
  }

  const neon = createOpenAI({
    baseURL: process.env.NEON_AI_GATEWAY_BASE_URL,
    apiKey: process.env.NEON_AI_GATEWAY_TOKEN,
    name: "neon-ai-gateway",
  });

  // Neon catalog IDs; override with NEON_AI_MODEL when needed.
  const modelId = process.env.NEON_AI_MODEL ?? "gpt-4o-mini";
  return neon(modelId);
}
