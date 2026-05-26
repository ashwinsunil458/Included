type ChatMessage = {
  role: "user" | "assistant" | "system";
  content: string;
};

type OpenRouterOptions = {
  temperature?: number;
  max_tokens?: number;
};

type OpenRouterResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  error?: {
    message?: string;
  };
};

export async function callOpenRouter(
  messages: ChatMessage[],
  options?: OpenRouterOptions,
): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL;

  if (!apiKey) {
    throw new Error("OpenRouter API key is not configured.");
  }

  if (!model) {
    throw new Error("OpenRouter model is not configured.");
  }

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "HTTP-Referer": process.env.OPENROUTER_SITE_URL ?? "",
      "X-Title": process.env.OPENROUTER_APP_NAME ?? "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: options?.temperature ?? 0.3,
      max_tokens: options?.max_tokens ?? 2000,
    }),
  });

  const rawBody = await response.text();
  let data: OpenRouterResponse;

  try {
    data = rawBody ? (JSON.parse(rawBody) as OpenRouterResponse) : {};
  } catch {
    throw new Error(`OpenRouter returned invalid JSON: ${rawBody}`);
  }

  if (!response.ok) {
    const message = data.error?.message || rawBody || response.statusText;
    throw new Error(`OpenRouter request failed (${response.status}): ${message}`);
  }

  const content = data.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("OpenRouter response did not include message content.");
  }

  return content;
}
