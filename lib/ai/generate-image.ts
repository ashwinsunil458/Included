import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL || "gpt-image-1";

export async function generateImage(prompt: string): Promise<string> {
  const enhancedPrompt =
    `Educational diagram for students: ${prompt}. ` +
    `Clean, simple illustration. White background. ` +
    `No text overlays. Academic style.`;

  try {
    const response = await openai.images.generate({
      model: IMAGE_MODEL,
      prompt: enhancedPrompt,
      n: 1,
      size: "1024x1024",
      quality: "auto",
    } as any);

    const imageData = response.data?.[0];

    if (!imageData) {
      throw new Error("No image data in response");
    }

    if (imageData.b64_json) {
      return `data:image/png;base64,${imageData.b64_json}`;
    }

    if (imageData.url) {
      return imageData.url;
    }

    throw new Error("No url or b64_json in response");
  } catch (err: any) {
    console.error("[generateImage] Error:", {
      message: err.message,
      status: err.status,
      code: err.code,
    });
    throw err;
  }
}

export function extractVisualPrompts(text: string): { prompt: string; placeholder: string }[] {
  if (!text) return [];

  const results: { prompt: string; placeholder: string }[] = [];

  const pattern = /\[VISUAL:\s*([^\]]+)\]/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const p = match[1].trim();
    if (!results.find((r) => r.prompt === p)) {
      results.push({
        prompt: p,
        placeholder: match[0],
      });
    }
  }

  return results;
}
