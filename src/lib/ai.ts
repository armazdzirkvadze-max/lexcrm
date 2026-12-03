// LexCRM AI assistant. The app runs fully in the browser on Firebase, so an
// AI model needs a small server (for example a Firebase Cloud Function) that
// holds the API key. Set VITE_AI_ENDPOINT to that function's URL; it should
// accept POST { prompt, context } and answer { text }.

const ENDPOINT = import.meta.env.VITE_AI_ENDPOINT as string | undefined;

export const aiConfigured = () => Boolean(ENDPOINT);

export class AINotConfiguredError extends Error {
  constructor() {
    super("AI_NOT_CONFIGURED");
  }
}

export async function askAI(prompt: string, context?: Record<string, unknown>): Promise<string> {
  if (!ENDPOINT) throw new AINotConfiguredError();
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, context }),
  });
  if (!res.ok) throw new Error(`AI request failed (${res.status})`);
  const data = (await res.json()) as { text?: string };
  return data.text ?? "";
}
