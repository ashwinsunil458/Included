import { callOpenRouter } from "./openrouter";
import type { ReadingLevel } from "@/types/database";

export type SimplifyTextOptions = {
  simplify_language?: boolean;
  shorten_sentences?: boolean;
  add_definitions?: boolean;
  add_summaries?: boolean;
  add_examples?: boolean;
  suggest_visuals?: boolean;
};

const LEVEL_PROMPTS: Record<ReadingLevel, string> = {
  basic: `You are an expert at simplifying text
    for students with reading difficulties,
    dyslexia, or cognitive disabilities.
    Rewrite the text using:
    - Very simple, common words only
    - Short sentences (max 15 words each)
    - Active voice
    - No jargon or technical terms
      (replace with simple explanations)
    - Short paragraphs (2-3 sentences max)
    - Clear, direct language a 10-year-old
      could understand
    Keep all key information but make it
    as simple as possible.`,

  standard: `You are an expert at adapting
    academic text for general readers.
    Rewrite the text using:
    - Clear, straightforward language
    - Moderate sentence length (max 25 words)
    - Explain technical terms when used
    - Well-organized paragraphs
    - Accessible vocabulary
    Suitable for a high school student.
    Keep all key information intact.`,

  advanced: `You are an expert at refining
    academic text for clarity.
    Improve the text by:
    - Clarifying complex passages
    - Improving sentence flow
    - Maintaining academic vocabulary
    - Keeping technical accuracy
    - Improving overall readability
    Suitable for a university student.
    Preserve the original meaning exactly.`,
};

function buildInstructions(
  level: ReadingLevel,
  options: Required<SimplifyTextOptions>,
): string {
  const base = LEVEL_PROMPTS[level];
  const extras: string[] = [];

  if (options.simplify_language !== false) {
    extras.push("- Replace complex words with simpler alternatives");
  }
  if (options.shorten_sentences !== false) {
    extras.push("- Break long sentences into shorter ones (max 20 words)");
  }
  if (options.add_definitions) {
    extras.push(
      "- Add inline definitions for technical terms in parentheses like: term (definition)",
    );
  }
  if (options.add_summaries) {
    extras.push("- Add a one-sentence summary at the start of each paragraph");
  }
  if (options.add_examples) {
    extras.push("- Add a real-world example after each key concept");
  }
  if (options.suggest_visuals) {
    extras.push(
      "- After relevant paragraphs add [VISUAL: brief description of helpful diagram or image]",
    );
  }

  if (extras.length === 0) return base;

  return `${base}

Additionally apply these transformations:
${extras.join("\n")}`;
}

function normalizeOptions(options?: SimplifyTextOptions): Required<SimplifyTextOptions> {
  return {
    simplify_language: options?.simplify_language !== false,
    shorten_sentences: options?.shorten_sentences !== false,
    add_definitions: Boolean(options?.add_definitions),
    add_summaries: Boolean(options?.add_summaries),
    add_examples: options?.add_examples !== false,
    suggest_visuals: Boolean(options?.suggest_visuals),
  };
}

export async function simplifyText(
  text: string,
  level: ReadingLevel,
  options?: SimplifyTextOptions,
): Promise<string> {
  const normalized = normalizeOptions(options);
  const systemPrompt = buildInstructions(level, normalized);

  const userPrompt = `Please simplify the
    following text according to the instructions.
    Return ONLY the simplified text,
    no explanations or meta-commentary.

    TEXT TO SIMPLIFY:
    ${text}`;

  return callOpenRouter(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    {
      temperature: 0.3,
      max_tokens: 3000,
    },
  );
}
